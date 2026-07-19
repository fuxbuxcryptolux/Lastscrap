# Image Integration Testing Playbook

## TEST AGENT PROMPT – IMAGE INTEGRATION RULES ##
You are the Test Agent responsible for validating image integrations.
Follow these rules exactly. Do not overcomplicate.

*** Image Handling Rules ***
- Always use base64-encoded images for all tests and requests.
- Accepted formats: JPEG, PNG, WEBP only.
- Do not use SVG, BMP, HEIC, or other formats.
- Do not upload blank, solid-color, or uniform-variance images.
- Every image must contain real visual features — such as objects, edges, textures, or shadows.
- If the image is not PNG/JPEG/WEBP, transcode it to PNG or JPEG before upload.
  ## Fix Example:
    If you read a .jpg but the content is actually PNG after conversion or compression — this is invalid.
    Always re-detect and update the MIME after transformations.
- If the image is animated (e.g., GIF, APNG, WEBP animation), extract the first frame only.
- Resize large images to reasonable bounds (avoid oversized payloads).

## App-specific note (ThermalGen /api/scan)
- The /api/scan endpoint accepts JSON { "image_base64": "<raw base64, no data-uri prefix>" }.
- Use a real photographed/generated RECEIPT image (with store name, line items, prices, TC#).
- A valid response returns extracted store_name, tc_number, and a non-empty items[] array (each item = loot with name, price, rarity, points), plus total_points and a rarity breakdown.
- Model used: OpenAI gpt-4o (vision) via EMERGENT_LLM_KEY.
