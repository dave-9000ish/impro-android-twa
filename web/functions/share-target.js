function combineSharedText({ title, text, url }) {
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  const cleanText = typeof text === "string" ? text.trim() : "";
  const cleanUrl = typeof url === "string" ? url.trim() : "";
  const parts = [];
  if (cleanTitle && !cleanText.includes(cleanTitle)) {
    parts.push(cleanTitle);
  }
  if (cleanText) {
    parts.push(cleanText);
  }
  if (cleanUrl && !parts.some((p) => p.includes(cleanUrl))) {
    parts.push(cleanUrl);
  }
  return parts.join("\n");
}

export async function onRequestPost({ request }) {
  const requestUrl = new URL(request.url);
  let combinedText = "";
  try {
    const formData = await request.formData();
    combinedText = combineSharedText({
      title: formData.get("title"),
      text: formData.get("text"),
      url: formData.get("url"),
    });
  } catch {
    combinedText = "";
  }
  const dest = new URL("/intent/compose", requestUrl.origin);
  if (combinedText) {
    dest.searchParams.set("text", combinedText);
  }
  return Response.redirect(dest.toString(), 303);
}
