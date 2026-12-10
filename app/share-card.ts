export type CardText = {
  species: string;
  speciesEn: string;
  length?: string;
  water: string;
  when: string;
  outcome: string;
  site: string;
};

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
const PHOTO_HEIGHT = 860;
const FONT = '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif';

function fitText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (context.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut}…`;
}

// Drawn entirely in the browser; sharing it is the reader's own move.
export async function drawCatchCard(photo: Blob | undefined, text: CardText): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const context = canvas.getContext("2d")!;

  const background = context.createLinearGradient(0, 0, 0, CARD_HEIGHT);
  background.addColorStop(0, "#0d5c49");
  background.addColorStop(1, "#16302a");
  context.fillStyle = background;
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  if (photo) {
    const bitmap = await createImageBitmap(photo);
    // Cover the photo band, cropping whichever side overflows.
    const scale = Math.max(CARD_WIDTH / bitmap.width, PHOTO_HEIGHT / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.drawImage(bitmap, (CARD_WIDTH - width) / 2, (PHOTO_HEIGHT - height) / 2, width, height);
    bitmap.close();
    const fade = context.createLinearGradient(0, PHOTO_HEIGHT - 220, 0, PHOTO_HEIGHT);
    fade.addColorStop(0, "rgba(13, 92, 73, 0)");
    fade.addColorStop(1, "rgba(13, 92, 73, 1)");
    context.fillStyle = fade;
    context.fillRect(0, PHOTO_HEIGHT - 220, CARD_WIDTH, 220);
  }

  const left = 72;
  const width = CARD_WIDTH - left * 2;
  let y = photo ? PHOTO_HEIGHT + 20 : 380;
  context.textBaseline = "alphabetic";

  context.fillStyle = "#ffffff";
  context.font = `800 92px ${FONT}`;
  // Below a photo the length shares the species' line, on the right.
  context.fillText(fitText(context, text.species, text.length && photo ? width - 440 : width), left, (y += 92));
  if (text.speciesEn && text.speciesEn !== text.species) {
    context.fillStyle = "rgba(255, 255, 255, 0.7)";
    context.font = `600 38px ${FONT}`;
    context.fillText(text.speciesEn, left, (y += 54));
  }

  if (text.length) {
    context.fillStyle = "#f2c14e";
    context.font = `800 120px ${FONT}`;
    context.textAlign = "right";
    context.fillText(text.length, CARD_WIDTH - left, photo ? PHOTO_HEIGHT + 112 : 260);
    context.textAlign = "left";
  }

  context.fillStyle = "#ffffff";
  context.font = `600 40px ${FONT}`;
  context.fillText(fitText(context, text.water, width), left, (y += 82));
  context.fillStyle = "rgba(255, 255, 255, 0.75)";
  context.font = `500 34px ${FONT}`;
  context.fillText(fitText(context, `${text.when} · ${text.outcome}`, width), left, (y += 56));

  context.fillStyle = "rgba(255, 255, 255, 0.55)";
  context.font = `600 28px ${FONT}`;
  context.fillText(text.site, left, CARD_HEIGHT - 60);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not draw the card"))), "image/jpeg", 0.9),
  );
}
