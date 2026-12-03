import { defineQuery } from "next-sanity";

// Pieces without both images are skipped, the gallery needs the two to overlay them.
// Ordered by drag and drop in the studio (orderRank); pieces not ordered yet fall back to the date.
// "slug": the piece page is /pieces/<slug>; the id stands in until the slug is set in the studio.
export const PIECES_QUERY = defineQuery(`
  *[_type == "piece" && defined(image.asset) && defined(imageNoBg.asset)] | order(orderRank asc, date desc, _createdAt desc) {
    "id": _id,
    "slug": coalesce(slug.current, _id),
    title,
    "url": image.asset->url,
    "urlNoBg": imageNoBg.asset->url
  }
`);

// One piece, for its page (/pieces/[slug]), by slug (or by id, see PIECES_QUERY).
// The image sizes let the page show each image at its own ratio.
// "gallery": the other images, in the studio order, shown after the main one.
export const PIECE_QUERY = defineQuery(`
  *[_type == "piece" && defined(image.asset) && (slug.current == $slug || _id == $slug)][0] {
    "id": _id,
    title,
    date,
    size,
    material,
    description,
    "url": image.asset->url,
    "width": image.asset->metadata.dimensions.width,
    "height": image.asset->metadata.dimensions.height,
    "gallery": coalesce(gallery, [])[defined(asset)] {
      "key": _key,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height
    }
  }
`);

// Drawings without an image are skipped. The hover image is optional:
// "hover" is null when there is none, and the grid then shows no swap.
// Ordered by drag and drop in the studio (orderRank); drawings not ordered yet fall back to the date.
export const DRAWINGS_QUERY = defineQuery(`
  *[_type == "drawing" && defined(image.asset)] | order(orderRank asc, date desc, _createdAt desc) {
    "id": _id,
    title,
    date,
    description,
    "url": image.asset->url,
    "hover": imageHover.asset->url
  }
`);

// Singleton with a fixed id: texts of the Story mode, the drawings stay in drawingStoryData.
export const DRAWING_STORY_QUERY = defineQuery(`
  *[_id == "drawingStory"][0] {
    section1Text,
    section3Text
  }
`);

// Singleton with a fixed id: the grid cells, read row by row (5 per row).
// "type" keeps the names used by WorldGrid; "src" is the image or the video url.
export const WORLD_QUERY = defineQuery(`
  *[_id == "world"][0].cells[] {
    "id": _key,
    "type": select(
      _type == "photoCropCell" => "photoCrop",
      _type == "photoFullCell" => "photoFull",
      _type == "textCell" => "text",
      _type == "videoCell" => "video",
      "empty"
    ),
    "src": coalesce(image.asset->url, video.asset->url),
    "alt": image.alt,
    text
  }
`);

// Singleton with a fixed id. The text has no styles or marks in the studio,
// so each block is flattened to a plain string, one per paragraph.
export const ABOUT_QUERY = defineQuery(`
  *[_id == "about"][0] {
    "url": image.asset->url,
    "alt": image.alt,
    "paragraphs": text[_type == "block"] {
      "key": _key,
      "text": pt::text(@)
    }
  }
`);

// Exhibitions without an image are skipped, the row layout needs one.
// "images": the main image first, then the other images in the studio order.
export const EXHIBITIONS_QUERY = defineQuery(`
  *[_type == "exhibition" && defined(image.asset)] | order(year desc, _createdAt desc) {
    "id": _id,
    name,
    year,
    description,
    "images": ([image] + coalesce(gallery, []))[defined(asset)].asset->url
  }
`);

// Singleton with a fixed id: the animated background of the home page. "speed": speed of the whole
// motion; "pieces": the floating pieces, in the studio order. Pieces without an image are skipped.
// "id": the item's key, it stays the same when the order changes. The image size gives each piece
// its ratio. Motion values left empty in the studio are null: the frontend defaults are used.
// "slug": its Learn more page is /learn-more/<slug>; the key stands in until the slug is set.
export const FLOATING_PIECES_QUERY = defineQuery(`
  *[_id == "floatingPieces"][0] {
    speed,
    "pieces": coalesce(pieces, [])[defined(image.asset)] {
      "id": _key,
      "slug": coalesce(slug.current, _key),
      title,
      date,
      description,
      "url": image.asset->url,
      "width": image.asset->metadata.dimensions.width,
      "height": image.asset->metadata.dimensions.height,
      speed,
      scaleFloating,
      scaleOpen,
      rotationSpeed
    }
  }
`);

// One floating piece, for its Learn more page (/learn-more/[slug]), by slug (or by key, see
// FLOATING_PIECES_QUERY). "id", "slug", title and date: the same as in the background, the page
// opens the piece there when it's reached another way (link, reload).
// "gallery": its other views, in the studio order, with their sizes to show each at its own ratio.
export const FLOATING_PIECE_QUERY = defineQuery(`
  *[_id == "floatingPieces"][0].pieces[defined(image.asset) && (slug.current == $slug || _key == $slug)][0] {
    "id": _key,
    "slug": coalesce(slug.current, _key),
    title,
    date,
    size,
    material,
    description,
    "gallery": coalesce(gallery, [])[defined(asset)] {
      "key": _key,
      "url": asset->url,
      "width": asset->metadata.dimensions.width,
      "height": asset->metadata.dimensions.height
    }
  }
`);
