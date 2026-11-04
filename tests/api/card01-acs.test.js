// Card 01 · TRN-01 · Register a taxpayer · API checks for AC-1 to AC-8 (latest story, Nov 4)
// Runs under the CI name-tag (UCTP_NAME_TAG), never Ana-4821.
const { api, check, finish, newMobile, HEADERS, NO_USER, ME } = require('../../helpers/api-client');

const NAME_MSG = "2-100 characters: letters, spaces, . - ' and Ñ only";
const MOBILE_MSG = 'must be a PH mobile 09XXXXXXXXX or +639XXXXXXXXX';
const EMAIL_MSG = 'invalid email format';
const DUP_MSG = 'already registered for this tenant';
const P = '/api/v1/training/taxpayers';
const B = { ...HEADERS, 'X-User-ID': `${ME}-B` };
const LOWER = { ...HEADERS, 'X-User-ID': ME.toLowerCase() };

const ok201 = (r) => r.status === 201;
const err = (r, field, msg) => r.status === 422 && r.body?.detail?.[field] === msg;

(async () => {
  if (ME === 'Ana-4821') { check('GUARD', 'Name-tag is not Ana-4821', 'own tag', ME, false); return finish('card01-acs'); }

  // AC-1 create
  const m1 = newMobile();
  const a1 = await api('POST', P, { full_name: 'Rosa Dela Cruz', mobile: m1 });
  check('AC-1', 'Create taxpayer', '201 full_name + mobile', a1, ok201(a1) && a1.body.full_name === 'Rosa Dela Cruz' && a1.body.mobile === m1);
  const id = a1.body?.taxpayer_id;

  // AC-3 trim
  const m3 = newMobile();
  const a3 = await api('POST', P, { full_name: '  Rosa Trim  ', mobile: m3 });
  check('AC-3', 'Spaces around the name are removed', '201 "Rosa Trim"', a3, ok201(a3) && a3.body.full_name === 'Rosa Trim');

  // AC-2 the same details in my list
  const list = await api('GET', P);
  const row = Array.isArray(list.body) && list.body.find(t => t.taxpayer_id === id);
  check('AC-2', 'My list holds the same details', 'row name/mobile/email null', list, !!row && row.full_name === 'Rosa Dela Cruz' && row.mobile === m1 && row.email === null);
  const row3 = Array.isArray(list.body) && list.body.find(t => t.mobile === m3);
  check('AC-3b', 'Trimmed name in my list', '"Rosa Trim"', row3 || list.status, !!row3 && row3.full_name === 'Rosa Trim');

  // AC-4 duplicate
  const a4 = await api('POST', P, { full_name: 'Ben Dela Cruz', mobile: m1 });
  check('AC-4', 'Same mobile again', `409 ${DUP_MSG}`, a4, a4.status === 409 && a4.body?.detail?.mobile === DUP_MSG);
  const plus = '+639' + m1.slice(2);
  const a4b = await api('POST', P, { full_name: 'Ben Dela Cruz', mobile: plus });
  check('AC-4b', 'Same mobile in +639 form', `409 ${DUP_MSG}`, a4b, a4b.status === 409 && a4b.body?.detail?.mobile === DUP_MSG);

  // AC-5 name
  const nameCases = [
    ['AC-5a', '1 character "A"', 'A', false],
    ['AC-5b', '1 character with spaces "  A  "', '  A  ', false],
    ['AC-5c', '2 characters "Al"', 'Al', true],
    ['AC-5d', '100 letters', 'A'.repeat(100), true],
    ['AC-5e', '101 letters', 'A'.repeat(101), false],
    ['AC-5f', "Ñ . - ' accepted", "Ñoño O'Brien-Cruz Jr.", true],
    ['AC-5g', 'lower-case ñ accepted', 'Peña', true],
    ['AC-5h', 'digit refused', 'Ana 2', false],
    ['AC-5i', 'other symbol refused', 'Ana@Cruz', false],
    ['AC-5j', 'blank refused', '', false],
  ];
  for (const [cid, label, name, good] of nameCases) {
    const r = await api('POST', P, { full_name: name, mobile: newMobile() });
    check(cid, `Name: ${label}`, good ? '201' : `422 ${NAME_MSG}`, r, good ? ok201(r) : err(r, 'full_name', NAME_MSG));
  }

  // AC-6 email
  const local254 = 'a'.repeat(254 - '@example.com'.length) + '@example.com';
  const local255 = 'a' + local254;
  const emailCases = [
    ['AC-6a', 'no email field', undefined, true],
    ['AC-6b', 'valid email', 'rosa@example.com', true],
    ['AC-6c', 'no @', 'rosa.example.com', false],
    ['AC-6d', 'two @', 'rosa@@example.com', false],
    ['AC-6e', 'no dot after @', 'rosa@examplecom', false],
    ['AC-6f', '254 characters', local254, true],
    ['AC-6g', '255 characters', local255, false],
  ];
  for (const [cid, label, email, good] of emailCases) {
    const body = { full_name: 'Rosa Email', mobile: newMobile() };
    if (email !== undefined) body.email = email;
    const r = await api('POST', P, body);
    const savedOk = good && ok201(r) && (email === undefined ? r.body.email === null : r.body.email === email);
    check(cid, `Email: ${label}`, good ? '201' : `422 ${EMAIL_MSG}`, r, good ? savedOk : err(r, 'email', EMAIL_MSG));
  }
  const blank = await api('POST', P, { full_name: 'Rosa Blank', mobile: newMobile(), email: '' });
  check('AC-6h', 'Email: empty string = no email', '201 email null', blank, ok201(blank) && blank.body.email === null);

  // AC-8 mobile
  const base = newMobile();
  const mobileCases = [
    ['AC-8a', '10 digits', base.slice(0, 10), false],
    ['AC-8b', '12 digits', base + '1', false],
    ['AC-8c', 'spaces', `${base.slice(0, 4)} ${base.slice(4, 7)} ${base.slice(7)}`, false],
    ['AC-8d', 'dashes', `${base.slice(0, 4)}-${base.slice(4, 7)}-${base.slice(7)}`, false],
    ['AC-8e', 'starts 08', '08' + base.slice(2), false],
    ['AC-8f', '+63 without 9', '+638' + base.slice(2), false],
    ['AC-8g', 'blank', '', false],
  ];
  for (const [cid, label, mobile, good] of mobileCases) {
    const r = await api('POST', P, { full_name: 'Rosa Mobile', mobile });
    check(cid, `Mobile: ${label}`, `422 ${MOBILE_MSG}`, r, err(r, 'mobile', MOBILE_MSG));
  }
  const p8 = newMobile();
  const a8 = await api('POST', P, { full_name: 'Rosa Plus', mobile: '+639' + p8.slice(3) });
  check('AC-8h', 'Mobile: +639 form accepted, saved as 09', `201 mobile 09${p8.slice(3)}`, a8, ok201(a8) && a8.body.mobile === '09' + p8.slice(3));

  // AC-7 privacy
  const bl = await api('GET', P, undefined, B);
  check('AC-7a', 'Tag B list', '200 []', bl, bl.status === 200 && Array.isArray(bl.body) && bl.body.length === 0);
  const bi = await api('GET', `${P}/${id}`, undefined, B);
  check('AC-7b', 'Tag B reads my taxpayer', '404 Not Found', bi, bi.status === 404 && bi.body?.detail === 'Not Found');
  const lo = await api('GET', `${P}/${id}`, undefined, LOWER);
  check('AC-7c', 'My tag in lower case is another user', '404 Not Found', lo, lo.status === 404);
  const nu = await api('GET', `${P}/${id}`, undefined, NO_USER);
  check('AC-7d', 'No X-User-ID', '422 required header', nu, nu.status === 422 && nu.body?.detail?.['X-User-ID'] === 'required header');
  const bd = await api('POST', P, { full_name: 'Bea Other', mobile: m1 }, B);
  check('AC-7e', 'Tag B registers my mobile (AC-4/AC-7 conflict, expected refused)', `409 ${DUP_MSG}`, bd, bd.status === 409);
  const mine = Array.isArray(list.body) && list.body.every(t => !t.created_by || t.created_by === ME);
  check('AC-7f', 'My list holds only my records', `created_by = ${ME}`, `${list.body?.length} rows`, mine);

  finish('card01-acs');
})();
