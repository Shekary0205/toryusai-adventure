# すけっと画像の補修

- Tool: built-in image_gen (transparent image edit)
- Original: `src/assets/suketto.png` (294 × 280, preserved)
- Result: `src/assets/suketto-hd.png` (1254 × 1254, alpha transparency)
- Used by: `src/App.tsx`, `src/PotatoFryGame.tsx`
- AI restoration, not a recovered original: minor linework differences are possible.

## Final prompt

Use case: precise-object-edit. Input image is the edit target: Suketto mascot game sprite. Restore this exact low-resolution drawing into a crisp high-resolution transparent PNG, about 1024x1024. Preserve the exact character, silhouette, pose, proportions, expression, cream fur, white muzzle and ear patches, pink paw pads, red/pink apron, tail position, and hand-drawn illustration style. Smooth jagged aliased edges and remove compression noise, retain natural smooth dark outlines and flat colors. Apron heart text reads 'WE' then 'LOVE' then 'WELFARE', with LOVE represented by a heart as in original. Remove the stray detached cream vertical fragment at the extreme upper right; it is not part of the cat. Entire cat visible, tightly framed with only small transparent margins. True transparent background, no shadow, no new elements, no redesign.
