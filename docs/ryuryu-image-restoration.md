# りゅうりゅうくん画像の補修

- Tool: built-in image_gen (transparent image edit)
- Original: `src/assets/shinryu.png` (443 × 512, preserved)
- Result: `src/assets/ryuryu-hd.png` (1166 × 1349, alpha transparency)
- Used by: `src/App.tsx` through the existing `shinryuIcon` import (dialogue portraits, battle party, and the RYU-STORE encounter)
- Restoration removes visible white background speckles and improves outline clarity while retaining the festival costume and original composition.
- AI restoration, not a recovered original: minor differences in linework and lettering are possible.
- Validation: visually inspected the generated illustration, confirmed dimensions and alpha, and passed `npm run build`.

## Final prompt

Use case: precise-object-edit. Input image is the EDIT TARGET, the existing Ryuryu-kun festival dragon game portrait. Restore this exact illustration as a crisp high-resolution PNG with a genuinely transparent background, approximately 1024x1184 pixels, preserving the portrait aspect ratio and the exact original crop. Change ONLY image quality: remove pixelation, compression noise, rough edges, stray white speckles and white background remnants around and between the character and props. Preserve the existing green dragon identity, expression, eye shapes, warm blush, pale muzzle, yellow fluffy crest, brown branch antlers, red and white twisted festival headband and ends, red happi coat, dark lapel with the same visible Japanese festival lettering, pale yellow belly, small flame-tipped tail at the left, delicate long curved whiskers, and curved brown branch with green leaves and purple wisteria at the right. Preserve all relative positions, proportions, pose, framing, colors, hand-painted soft shading, and illustration style; gently smooth the original outlines without thickening them or redesigning the character. Keep visible lapel lettering as in the original, including 藤龍祭; do not invent extra words, logos or date digits. The lower torso and branch are intentionally cropped at the image edges exactly as in the source; do not generate a full-body version. No background, no drop shadow, no glow, no white halo, no detached noise, no new objects. All empty space must have true zero alpha. Retain fine details such as whiskers and wisteria petals.
