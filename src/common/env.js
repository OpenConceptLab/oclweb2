// TBv2 is served from app[.<env>].openconceptlab.org and from app.v2[.<env>] and app.classic[.<env>].openconceptlab.org,
// where it stays once TBv3 becomes the default Term Browser; each host names the same environment.
export const toAppOrigin = origin => origin.replace(/:\/\/app\.(v2|classic)\./, '://app.')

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

// TBv3 is the default Term Browser at app[.<env>].openconceptlab.org and is still at app.v3[.<env>]. The other app hosts
// (app.v2, app.classic) are TBv2's.
const TBV3_URL = /^https:\/\/app\.(v3\.)?([a-z]+\.)*openconceptlab\.org([/?#]|$)/
export const isTBv3URL = url => TBV3_URL.test(url || '') && !/^https:\/\/app\.classic\./.test(url)
