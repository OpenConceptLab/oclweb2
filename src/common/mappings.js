// The name a form fills in and saves on a mapping for a concept it links, from the concept's own page: a list doesn't
// say whether it's public. Everyone who can view the mapping sees what's saved on it, so a private concept's name is its
// author's to type.
export const getNameToCopy = concept => concept && concept.public_can_view ? (concept.display_name || '') : '';

const slashed = address => address.replace(/\/?$/, '/');
const decoded = address => { try { return decodeURIComponent(address) } catch(e) { return address } };
// The concept an end of a mapping points to: its URL, or else its source and code. '' for none.
export const conceptAt = (fields, prefix) => {
  const url = fields[`${prefix}_concept_url`];
  const source = fields[`${prefix}_source_url`];
  const code = fields[`${prefix}_concept_code`];
  if(url)
    return slashed(decoded(url));
  return source && code ? `${slashed(decoded(source))}concepts/${code}/` : '';
};
