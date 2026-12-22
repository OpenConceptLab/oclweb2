// The name a form fills in and saves on a mapping for a concept it links, from the concept's own page: a list doesn't
// say whether it's public. Everyone who can view the mapping sees what's saved on it, so a private concept's name is its
// author's to type.
export const getNameToCopy = concept => concept && concept.public_can_view ? (concept.display_name || '') : '';
