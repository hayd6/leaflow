export const sources = {
  event_tsmt: "Thẻ chúc Tiếp sức mùa thi",
  event_openday: "Trạm Tiếp Nhịp Flow (Open Day)",
  event_career: "Sự kiện Career Fair",
  event_tramdh: "Trạm Mùa Thi Đại Học",
  cvs_poster: "Poster cửa hàng tiện lợi (CVS)",
  cvs_strip: "Strip cửa hàng tiện lợi (CVS)",
  lcd_ktx: "Màn hình LCD thang máy",
  video_hero: "Video chiến dịch OWN YOUR PACE",
  video_55s: "Video chiến dịch OWN YOUR PACE",
};

export const flavors = [
  {
    id: "oatmilk",
    name: "Oatmilk",
    kcal: "85 kcal",
    color: "#e8dabc",
    tint: "#f3e8ce",
    front: "Yến mạch êm dịu buổi sáng · Low-GI dự kiến",
    short: "Yến mạch béo dịu",
    detail: "Low-GI dự kiến · Gợi ý 07:00–09:00",
    price: "29.000đ/lon",
    ingredients: "Sữa yến mạch",
  },
  {
    id: "fizz",
    name: "Fizz",
    kcal: "0 kcal",
    color: "#b5ce76",
    tint: "#e2ecc4",
    front: "Sparkling · 0 g đường",
    short: "Sủi nhẹ, 0 g đường",
    detail: "Gợi ý 13:30–16:00 và 18:00–22:00",
    price: "29.000đ/lon",
    ingredients: "Nước có gas nhẹ",
  },
  {
    id: "yuzu",
    name: "Yuzu",
    kcal: "15 kcal",
    color: "#e6c45e",
    tint: "#f7e6a8",
    front: "Cam quýt · Vitamin C dự kiến",
    short: "Thanh nhẹ vị cam quýt",
    detail: "Vitamin C dự kiến · Trong Discovery Box",
    price: "79.000đ/hộp 3 vị",
    ingredients: "Chiết xuất Yuzu",
  },
];

export const media = (name) => `${import.meta.env.BASE_URL}media/${name}`;

export async function loadConfig(base = import.meta.env.BASE_URL) {
  try {
    const response = await fetch(
      `${base}campaign-config.json`,
      { cache: "no-cache" },
    );
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

export function voucherPayload(template, code) {
  if (typeof template !== "string" || !template.trim() || template.length > 500)
    return code;
  return template.trim().replaceAll("{code}", code);
}

export function campaignDestination(config, source) {
  const url =
    publicUrl(config.qrTargets?.[source]) ||
    publicUrl(config.siteUrl) ||
    new URL("./", location.href);
  url.searchParams.delete("go");
  url.searchParams.set("src", source);
  return url;
}

export function publicUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}
