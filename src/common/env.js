// TBv2 is served from app[.<env>].openconceptlab.org and from app.v2[.<env>].openconceptlab.org, where it stays
// once TBv3 becomes the default Term Browser; either host names the same environment.
export const toAppOrigin = origin => origin.replace('://app.v2.', '://app.')

export const getEnv = forURL => {
  const fqdn = toAppOrigin(window.location.origin);

  if(fqdn.match('app.staging.openconceptlab'))
    return 'staging';
  if(fqdn.match('app.qa.openconceptlab'))
    return 'qa';
  if(fqdn.match('app.demo.openconceptlab'))
    return 'demo';
  if(fqdn.match('app.dev.openconceptlab'))
    return 'dev';
  if(fqdn.match('app.staging.who.openconceptlab'))
    return forURL ? 'staging.who' : 'staging-who';
  if(fqdn.match('app.openconceptlab'))
    return forURL ? '' : 'production';

  return 'development';
}

// TBv3 is the default Term Browser at app[.<env>].openconceptlab.org and is still at app.v3[.<env>]. app.v2[.<env>] is
// TBv2's, and the digit keeps it out of ([a-z]+\.)*.
const TBV3_URL = /^https:\/\/app\.(v3\.)?([a-z]+\.)*openconceptlab\.org([/?#]|$)/
export const isTBv3URL = url => TBV3_URL.test(url || '')

// The TBv3 origin for the environment this TBv2 is in: TBv3 is the default Term Browser at app[.<env>].
export const toTBv3Origin = origin => {
  const host = (origin || '').replace(/^[a-z]+:\/\//, '')
  if(host.includes('localhost'))
    return 'http://localhost:4002'
  if(/^app\.([a-z0-9]+\.)*openconceptlab\.org$/.test(host))
    return toAppOrigin(origin)
  return 'https://app.openconceptlab.org'
}
