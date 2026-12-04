/* =====================================================
   MELOTUTOR — COUNTRY, FLAG AND CURRENCY
   File: countries.js
   One place that knows every country, its flag and its currency.
   Kenya pays in KES, Tanzania in TZS, everyone else in USD.
   Load it before the page script (after config.js where a page uses MT_COUNTRY.sync).
===================================================== */
(function () {
  'use strict';

  var RAW = 'KE Kenya|TZ Tanzania|UG Uganda|RW Rwanda|BI Burundi|CD DR Congo|ET Ethiopia|SO Somalia|SS South Sudan|ZM Zambia|MW Malawi|MZ Mozambique|ZW Zimbabwe|ZA South Africa|NG Nigeria|GH Ghana|' +
    'US United States|GB United Kingdom|CA Canada|AU Australia|DE Germany|FR France|IT Italy|ES Spain|NL Netherlands|SE Sweden|NO Norway|DK Denmark|FI Finland|IE Ireland|AE United Arab Emirates|SA Saudi Arabia|QA Qatar|IN India|CN China|JP Japan|KR South Korea|BR Brazil|' +
    'AF Afghanistan|AL Albania|DZ Algeria|AD Andorra|AO Angola|AG Antigua and Barbuda|AR Argentina|AM Armenia|AT Austria|AZ Azerbaijan|BS Bahamas|BH Bahrain|BD Bangladesh|BB Barbados|BY Belarus|BE Belgium|BZ Belize|BJ Benin|BT Bhutan|BO Bolivia|BA Bosnia and Herzegovina|BW Botswana|BN Brunei|BG Bulgaria|BF Burkina Faso|CV Cabo Verde|KH Cambodia|CM Cameroon|CF Central African Republic|TD Chad|CL Chile|CO Colombia|KM Comoros|CG Congo|CR Costa Rica|CI Côte d’Ivoire|HR Croatia|CU Cuba|CY Cyprus|CZ Czechia|DJ Djibouti|DM Dominica|DO Dominican Republic|EC Ecuador|EG Egypt|SV El Salvador|GQ Equatorial Guinea|ER Eritrea|EE Estonia|SZ Eswatini|FJ Fiji|GA Gabon|GM Gambia|GE Georgia|GR Greece|GD Grenada|GT Guatemala|GN Guinea|GW Guinea-Bissau|GY Guyana|HT Haiti|HN Honduras|HK Hong Kong|HU Hungary|IS Iceland|ID Indonesia|IR Iran|IQ Iraq|IL Israel|JM Jamaica|JO Jordan|KZ Kazakhstan|KW Kuwait|KG Kyrgyzstan|LA Laos|LV Latvia|LB Lebanon|LS Lesotho|LR Liberia|LY Libya|LI Liechtenstein|LT Lithuania|LU Luxembourg|MG Madagascar|MY Malaysia|MV Maldives|ML Mali|MT Malta|MR Mauritania|MU Mauritius|MX Mexico|MD Moldova|MC Monaco|MN Mongolia|ME Montenegro|MA Morocco|MM Myanmar|NA Namibia|NP Nepal|NZ New Zealand|NI Nicaragua|NE Niger|MK North Macedonia|OM Oman|PK Pakistan|PS Palestine|PA Panama|PG Papua New Guinea|PY Paraguay|PE Peru|PH Philippines|PL Poland|PT Portugal|RO Romania|RU Russia|LC Saint Lucia|WS Samoa|SM San Marino|ST São Tomé and Príncipe|SN Senegal|RS Serbia|SC Seychelles|SL Sierra Leone|SG Singapore|SK Slovakia|SI Slovenia|SB Solomon Islands|LK Sri Lanka|SD Sudan|SR Suriname|CH Switzerland|SY Syria|TW Taiwan|TJ Tajikistan|TH Thailand|TL Timor-Leste|TG Togo|TO Tonga|TT Trinidad and Tobago|TN Tunisia|TR Türkiye|TM Turkmenistan|UA Ukraine|UY Uruguay|UZ Uzbekistan|VU Vanuatu|VE Venezuela|VN Vietnam|YE Yemen';

  var LIST = RAW.split('|').map(function (s) { return { code: s.slice(0, 2), name: s.slice(3) }; });
  var BY = {};
  LIST.forEach(function (c) { BY[c.code] = c; });

  var K_COUNTRY = 'mt_country', K_CURRENCY = 'mt_currency';

  function norm(code) { code = String(code || '').trim().toUpperCase(); return BY[code] ? code : ''; }
  function name(code) { code = norm(code); return code ? BY[code].name : ''; }
  function flag(code) {                       /* the flag as an emoji, e.g. 🇰🇪 */
    code = norm(code);
    if (!code) return '🌐';
    return String.fromCodePoint(0x1F1E6 + code.charCodeAt(0) - 65, 0x1F1E6 + code.charCodeAt(1) - 65);
  }
  function flagImg(code, px) {                /* the flag as a picture: shows on every phone and computer */
    code = norm(code);
    px = px || 20;
    if (!code) return '<span class="flag-ico" aria-hidden="true">🌐</span>';
    var lc = code.toLowerCase();
    return '<img class="flag-ico" src="https://flagcdn.com/w40/' + lc + '.png" srcset="https://flagcdn.com/w80/' + lc + '.png 2x" width="' + px + '" height="' + Math.round(px * 0.75) + '" alt="' + name(code) + ' flag" loading="lazy" style="border-radius:3px;vertical-align:-3px;object-fit:cover">';
  }
  function currencyFor(code) { code = norm(code); return code === 'KE' ? 'KES' : code === 'TZ' ? 'TZS' : 'USD'; }

  function saved() { try { return norm(localStorage.getItem(K_COUNTRY)); } catch (e) { return ''; } }
  function save(code) {
    code = norm(code);
    try {
      if (code) { localStorage.setItem(K_COUNTRY, code); localStorage.setItem(K_CURRENCY, currencyFor(code)); }
      else { localStorage.removeItem(K_COUNTRY); localStorage.removeItem(K_CURRENCY); }
    } catch (e) { /* storage blocked: the country is still read from the profile each time */ }
  }
  function savedCurrency() { try { var c = localStorage.getItem(K_CURRENCY); return c === 'KES' || c === 'TZS' || c === 'USD' ? c : ''; } catch (e) { return ''; } }

  /* <option> tags with flags, Kenya and Tanzania first */
  function optionsHtml(selected, placeholder) {
    var first = LIST.slice(0, 2), rest = LIST.slice(2).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    function opt(c) { return '<option value="' + c.code + '"' + (c.code === selected ? ' selected' : '') + '>' + flag(c.code) + '  ' + c.name + '</option>'; }
    return (placeholder ? '<option value="">' + placeholder + '</option>' : '') + '<optgroup label="Where MeloTutor pays">' + first.map(opt).join('') + '</optgroup><optgroup label="Other countries">' + rest.map(opt).join('') + '</optgroup>';
  }

  /* Read the signed-in person's country from their profile and remember it on this device.
     Returns the 2-letter code, or '' if they have not chosen one yet. */
  async function sync(sb) {
    try {
      var s = await sb.auth.getSession();
      var user = s && s.data && s.data.session && s.data.session.user;
      if (!user) return saved();
      var r = await sb.from('profiles').select('country_code').eq('id', user.id).maybeSingle();
      var code = norm(r && r.data && r.data.country_code);
      if (!code) code = norm(user.user_metadata && user.user_metadata.country_code);   /* chosen at signup, profile not updated yet */
      if (code) save(code);
      return code;
    } catch (e) { return saved(); }
  }

  async function setMine(sb, code) {
    code = norm(code);
    if (!code) throw new Error('Choose your country.');
    var r = await sb.rpc('set_my_country', { p_code: code, p_name: name(code) });
    if (r.error) throw r.error;
    save(code);
    return code;
  }

  window.MT_COUNTRY = { list: LIST, name: name, flag: flag, flagImg: flagImg, currencyFor: currencyFor, saved: saved, save: save, savedCurrency: savedCurrency, optionsHtml: optionsHtml, sync: sync, setMine: setMine, norm: norm };
})();
