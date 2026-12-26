import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import uniform_filter

REF_PATH = r'C:\Users\J\.gemini\antigravity\brain\edcfd26d-45fa-4d70-9742-61bcb919e14d\.user_uploaded\media_1798244605523_29ef6c2a.jpg'
RENDER_PATH = sys.argv[1] if len(sys.argv) > 1 else r'c:\CodingProjects\sunflowerfield\sunflowerfield\test\out\shot_note.png'
OUT_PATH = r'c:\CodingProjects\sunflowerfield\sunflowerfield\test\out\comparison.png'

ref_img = Image.open(REF_PATH).convert('RGB')
ren_img = Image.open(RENDER_PATH).convert('RGB')
if ren_img.size != ref_img.size:
    ren_img = ren_img.resize(ref_img.size, Image.Resampling.LANCZOS)

ref = np.array(ref_img, dtype=np.float32)
ren = np.array(ren_img, dtype=np.float32)
H, W, _ = ref.shape

# 1) Exact pixel similarity (1 - MAE / 255)
abs_diff = np.abs(ref - ren)
mae = float(abs_diff.mean())
pixel_sim = (1.0 - mae / 255.0) * 100.0

# 2) RMSE / PSNR
mse = float(np.mean((ref - ren) ** 2))
psnr = 20.0 * np.log10(255.0 / np.sqrt(max(mse, 1e-6)))

# 3) Tolerance accuracy
px_max_diff = abs_diff.max(axis=2)
px_mean_diff = abs_diff.mean(axis=2)
tol20 = float((px_mean_diff <= 20).mean() * 100.0)
tol35 = float((px_mean_diff <= 35).mean() * 100.0)

# 4) Global SSIM (on luminance)
def ssim_score(img1, img2):
    L1 = 0.299 * img1[:,:,0] + 0.587 * img1[:,:,1] + 0.114 * img1[:,:,2]
    L2 = 0.299 * img2[:,:,0] + 0.587 * img2[:,:,1] + 0.114 * img2[:,:,2]
    C1 = (0.01 * 255) ** 2
    C2 = (0.03 * 255) ** 2
    mu1 = uniform_filter(L1, size=11)
    mu2 = uniform_filter(L2, size=11)
    mu1_sq, mu2_sq, mu1_mu2 = mu1**2, mu2**2, mu1 * mu2
    sig1_sq = uniform_filter(L1**2, size=11) - mu1_sq
    sig2_sq = uniform_filter(L2**2, size=11) - mu2_sq
    sig12 = uniform_filter(L1 * L2, size=11) - mu1_mu2
    num = (2 * mu1_mu2 + C1) * (2 * sig12 + C2)
    den = (mu1_sq + mu2_sq + C1) * (sig1_sq + sig2_sq + C2)
    return float((num / den).mean() * 100.0)

ssim_pct = ssim_score(ref, ren)

# 5) Macro color-band similarity (smoothed 16x16 regions)
ref_low = np.array(ref_img.resize((48, 84), Image.Resampling.BILINEAR), dtype=np.float32)
ren_low = np.array(ren_img.resize((48, 84), Image.Resampling.BILINEAR), dtype=np.float32)
macro_sim = (1.0 - float(np.abs(ref_low - ren_low).mean()) / 255.0) * 100.0

print(f'=== PIXEL SIMILARITY REPORT ===')
print(f'Pixel Similarity (1-MAE/255): {pixel_sim:.2f}%   (MAE={mae:.2f})')
print(f'Macro Color Match (48x84):    {macro_sim:.2f}%')
print(f'SSIM (luminance):             {ssim_pct:.2f}%')
print(f'PSNR:                         {psnr:.2f} dB')
print(f'Pixels within dRGB<=20:       {tol20:.1f}%')
print(f'Pixels within dRGB<=35:       {tol35:.1f}%')

# Region breakdown
regions = [
    ('Upper Sky (0-18%)',     0,   int(H*0.18), 0, W),
    ('Clouds Left (15-40%)',  int(H*0.15), int(H*0.40), 0, int(W*0.21)),
    ('Clouds Right (12-40%)', int(H*0.12), int(H*0.40), int(W*0.79), W),
    ('Note Card (15-39%)',    int(H*0.15), int(H*0.39), int(W*0.20), int(W*0.80)),
    ('Sunset Band (38-45%)',  int(H*0.38), int(H*0.45), 0, W),
    ('Far Hills (44-57%)',    int(H*0.44), int(H*0.57), 0, W),
    ('Hero Flowers (57-83%)', int(H*0.57), int(H*0.83), 0, W),
    ('Bottom Grass (83-100%)',int(H*0.83), H, 0, W),
]
print('\n--- Region Breakdown ---')
for name, y0, y1, x0, x1 in regions:
    r_mae = float(abs_diff[y0:y1, x0:x1].mean())
    r_sim = (1.0 - r_mae / 255.0) * 100.0
    m_ref = ref[y0:y1, x0:x1].mean(axis=(0,1))
    m_ren = ren[y0:y1, x0:x1].mean(axis=(0,1))
    print(f'  {name:24s} | sim={r_sim:5.2f}% (MAE={r_mae:5.1f}) | ref=({m_ref[0]:5.1f},{m_ref[1]:5.1f},{m_ref[2]:5.1f}) ren=({m_ren[0]:5.1f},{m_ren[1]:5.1f},{m_ren[2]:5.1f})')

# Save side-by-side comparison + amplified diff heatmap (half-res for crisp easy viewing)
cw, ch = W // 2, H // 2
diff_vis = np.clip(px_mean_diff * 2.5, 0, 255).astype(np.uint8)
heat = np.stack([
    diff_vis,
    np.clip(255 - diff_vis * 1.4, 0, 255).astype(np.uint8),
    np.clip(120 - diff_vis, 0, 255).astype(np.uint8),
], axis=2)

comp = Image.new('RGB', (cw * 3, ch + 28), (18, 16, 26))
comp.paste(ref_img.resize((cw, ch), Image.Resampling.LANCZOS), (0, 28))
comp.paste(ren_img.resize((cw, ch), Image.Resampling.LANCZOS), (cw, 28))
comp.paste(Image.fromarray(heat).resize((cw, ch), Image.Resampling.LANCZOS), (cw * 2, 28))

draw = ImageDraw.Draw(comp)
draw.text((10, 8), 'REFERENCE', fill=(245, 232, 200))
draw.text((cw + 10, 8), f'RENDER (Sim {pixel_sim:.1f}%, Macro {macro_sim:.1f}%)', fill=(245, 232, 200))
draw.text((cw * 2 + 10, 8), 'DIFF HEATMAP (red = larger diff)', fill=(255, 190, 160))
comp.save(OUT_PATH)
print(f'\nSaved comparison to {OUT_PATH}')
