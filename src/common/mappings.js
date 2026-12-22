// The name a form fills in and saves on a mapping for a concept it links, from the concept's own page: a list doesn't
// say whether it's public. Everyone who can view the mapping sees what's saved on it, so a private concept's name is its
// author's to type.
export const getNameToCopy = concept => concept && concept.public_can_view ? (concept.display_name || '') : '';

// A path by its segments, so that an escaped slash in a code stays apart from the slashes between segments
const segments = path => path.replace(/\/+$/, '').split('/').map(segment => {
  try { return decodeURIComponent(segment) } catch(e) { return segment }
});
const toPath = parts => `${parts.map(encodeURIComponent).join('/')}/`;

// The concept an end of a mapping points to: its URL, or else its source and code, '' for none. On an edit a blank
// source or code is the saved one (in `saved`), as the API reads it.
export const conceptAt = (fields, prefix, saved = {}) => {
  const url = fields[`${prefix}_concept_url`];
  const source = fields[`${prefix}_source_url`] || saved[`${prefix}_source_url`];
  const code = fields[`${prefix}_concept_code`] || saved[`${prefix}_concept_code`];
  if(url)
    return toPath(segments(url));
  return source && code ? toPath([...segments(source), 'concepts', code]) : '';
};
