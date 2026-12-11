// Photos for the site's store mocks — the fictional "Saltmoor" home-fragrance store.
//
//   node design/products/generate.mjs                    every product or scene whose raw image is missing
//   node design/products/generate.mjs fig-candle …       redo these (to reroll, change the seed in products.json first)
//   node design/products/generate.mjs --all              redo everything
//   node design/products/generate.mjs --webp             only rebuild the webp files from raw/
//
// products  → 1024² studio shots on white  → public/products/photo/<slug>.webp (400²)
// scenes    → store interiors / flat lays  → public/photos/<slug>.webp (webpWidth wide)
//
// Images come from Z-Image Turbo (Apache-2.0) on the team's ComfyUI (COMFY_URL, default the LAN GPU box).
// The GPU is shared with other apps, so the models are unloaded again when the run ends.
// raw/ (PNG) is not committed; the webp files are. Needs `cwebp` (brew install webp).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '../..');
const COMFY = process.env.COMFY_URL ?? 'http://192.168.1.10:8188';
const manifest = JSON.parse(fs.readFileSync(path.join(HERE, 'products.json'), 'utf8'));

const items = [
  ...manifest.products.map((p) => ({ ...p, w: 1024, h: 1024, prompt: `${manifest.style} The product: ${p.subject}.`, raw: path.join(HERE, 'raw', `${p.slug}.png`), webp: path.join(ROOT, 'public/products/photo', `${p.slug}.webp`), webpArgs: ['-resize', '400', '400'] })),
  ...(manifest.scenes ?? []).map((s) => ({ ...s, raw: path.join(HERE, 'raw/scenes', `${s.slug}.png`), webp: path.join(ROOT, 'public/photos', `${s.slug}.webp`), webpArgs: ['-resize', String(s.webpWidth), '0'] })),
];

const args = process.argv.slice(2);
const onlyWebp = args.includes('--webp');
const all = args.includes('--all');
const named = args.filter((a) => !a.startsWith('--'));
for (const n of named) if (!items.some((i) => i.slug === n)) throw new Error(`unknown slug ${n}`);

const workflow = (it) => ({
  1: { class_type: 'UNETLoader', inputs: { unet_name: 'z_image_turbo_bf16.safetensors', weight_dtype: 'default' } },
  2: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen_3_4b_fp8_mixed.safetensors', type: 'lumina2' } },
  3: { class_type: 'VAELoader', inputs: { vae_name: 'ae.safetensors' } },
  4: { class_type: 'ModelSamplingAuraFlow', inputs: { model: ['1', 0], shift: 3 } },
  5: { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: it.prompt } },
  6: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['5', 0] } },
  7: { class_type: 'EmptySD3LatentImage', inputs: { width: it.w, height: it.h, batch_size: 1 } },
  8: { class_type: 'KSampler', inputs: { model: ['4', 0], seed: it.seed, steps: 9, cfg: 1, sampler_name: 'res_multistep', scheduler: 'simple', positive: ['5', 0], negative: ['6', 0], latent_image: ['7', 0], denoise: 1 } },
  9: { class_type: 'VAEDecode', inputs: { samples: ['8', 0], vae: ['3', 0] } },
  10: { class_type: 'SaveImage', inputs: { images: ['9', 0], filename_prefix: `qsortby-web/${it.slug}` } },
});

async function render(it) {
  const t0 = Date.now();
  const res = await fetch(`${COMFY}/prompt`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: workflow(it), client_id: 'qsortby-web-photos' }) });
  const { prompt_id: id, ...rest } = await res.json();
  if (!id) throw new Error(`${it.slug}: ComfyUI refused the job: ${JSON.stringify(rest).slice(0, 500)}`);
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
    const job = (await (await fetch(`${COMFY}/history/${id}`)).json())[id];
    if (!job) { if (Date.now() - t0 > 600_000) throw new Error(`${it.slug}: timed out`); continue; }
    if (job.status?.status_str === 'error') throw new Error(`${it.slug}: ${JSON.stringify(job.status.messages).slice(0, 500)}`);
    const img = job.outputs?.['10']?.images?.[0];
    if (!img) continue;
    const q = new URLSearchParams({ filename: img.filename, subfolder: img.subfolder, type: img.type });
    fs.mkdirSync(path.dirname(it.raw), { recursive: true });
    fs.writeFileSync(it.raw, Buffer.from(await (await fetch(`${COMFY}/view?${q}`)).arrayBuffer()));
    console.log(`${it.slug}: ${((Date.now() - t0) / 1000).toFixed(1)}s (seed ${it.seed})`);
    return;
  }
}

const todo = onlyWebp ? [] : items.filter((it) => (named.length ? named.includes(it.slug) : all || !fs.existsSync(it.raw)));
try {
  for (const it of todo) await render(it);
} finally {
  if (todo.length) {
    // Give the shared GPU back to the other apps.
    await fetch(`${COMFY}/free`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ unload_models: true, free_memory: true }) }).catch(() => {});
  }
}
for (const it of items) {
  if (!fs.existsSync(it.raw)) continue;
  fs.mkdirSync(path.dirname(it.webp), { recursive: true });
  execFileSync('cwebp', ['-quiet', '-q', it.webpArgs[2] === '400' ? '82' : '80', ...it.webpArgs, it.raw, '-o', it.webp]);
}
console.log(`done: ${todo.length} rendered; webp rebuilt for every raw image`);
