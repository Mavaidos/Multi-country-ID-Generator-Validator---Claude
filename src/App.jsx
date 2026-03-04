import { useState } from "react";

// ─────────────────────────────────────────────────────
// ALGORITHMS
// ─────────────────────────────────────────────────────
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pad  = (n, l = 2) => String(n).padStart(l, '0');
const rndD = n => Array.from({ length: n }, () => rand(0, 9)).join('');
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];

function stdLuhnValid(s) {
  s = s.replace(/\D/g, '');
  let sum = 0, alt = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let d = +s[i];
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d; alt = !alt;
  }
  return sum % 10 === 0;
}
function stdLuhnDigit(partial) {
  const s = partial + '0';
  let sum = 0, alt = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let d = +s[i];
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d; alt = !alt;
  }
  return (10 - (sum % 10)) % 10;
}
function saCheck(f12) {
  let odd = 0;
  for (let i = 0; i < 12; i += 2) odd += +f12[i];
  let evenStr = '';
  for (let i = 1; i < 12; i += 2) evenStr += f12[i];
  const dblSum = String(+evenStr * 2).split('').reduce((a, c) => a + +c, 0);
  return (10 - ((odd + dblSum) % 10)) % 10;
}
const CN_W = [7,9,10,5,8,4,2,1,6,3,7,9,10,5,8,4,2];
const CN_C = '10X98765432';
function cnCheck(f17) {
  return CN_C[f17.split('').reduce((s,c,i) => s + +c * CN_W[i], 0) % 11];
}
function rndDate(y1 = 1950, y2 = 2003) {
  const yr = rand(y1, y2), mo = rand(1, 12);
  return { yr, mo, dy: rand(1, new Date(yr, mo, 0).getDate()) };
}

// ─────────────────────────────────────────────────────
// COUNTRY DEFINITIONS
// ─────────────────────────────────────────────────────
const COUNTRIES = {
  ZA: {
    name: 'South Africa', flag: '🇿🇦', label: 'SA ID Number',
    desc: '13-digit · YYMMDD G SSS C A Z · SA Luhn',
    generate({ g, ci }) {
      const gd = g === 'M' ? rand(5,9) : g === 'F' ? rand(0,4) : rand(0,9);
      const cit = ci === 'PR' ? 1 : ci === 'SA' ? 0 : (rand(0,4) === 0 ? 1 : 0);
      const { yr, mo, dy } = rndDate();
      const yy = pad(yr%100), mm = pad(mo), dd = pad(dy);
      const sss = pad(rand(0,999),3), a = rand(8,9);
      const f12 = `${yy}${mm}${dd}${gd}${sss}${cit}${a}`;
      const z = saCheck(f12);
      const fullYr = +yy > 25 ? 1900 + +yy : 2000 + +yy;
      return { id: f12+z, info: { 'Date of Birth': `${dd} ${MONTHS[mo-1]} ${fullYr}`, Gender: gd>=5?'Male':'Female', Citizenship: cit===0?'SA Citizen':'Permanent Resident', Sequence: sss, 'Check Digit': String(z), Algorithm: 'SA Luhn' } };
    },
    validate(id) {
      id = id.trim();
      if (!/^\d{13}$/.test(id)) return { ok:false, why:'Must be exactly 13 digits' };
      const yy=+id.slice(0,2), mm=+id.slice(2,4), dd=+id.slice(4,6);
      if (mm<1||mm>12) return { ok:false, why:`Invalid month: ${pad(mm)}` };
      const yr = yy>25 ? 1900+yy : 2000+yy;
      if (dd<1||dd>new Date(yr,mm,0).getDate()) return { ok:false, why:`Invalid day: ${pad(dd)}` };
      if (saCheck(id.slice(0,12)) !== +id[12]) return { ok:false, why:'Checksum mismatch — SA Luhn failed' };
      const gd=+id[6], ci=+id[10];
      return { ok:true, info: { 'Date of Birth': `${pad(dd)} ${MONTHS[mm-1]} ${yr}`, Gender: gd>=5?'Male':'Female', Citizenship: ci===0?'SA Citizen':'Permanent Resident', Sequence: id.slice(7,10), 'Check Digit': id[12], Algorithm: 'SA Luhn ✓' } };
    }
  },
  BW: { name:'Botswana', flag:'🇧🇼', label:'Omang', desc:'9-digit · Standard Luhn',
    generate() { const p=rndD(8); const c=stdLuhnDigit(p); return { id:p+c, info:{'Check Digit':String(c),Algorithm:'Standard Luhn'} }; },
    validate(id) { id=id.trim(); if(!/^\d{9}$/.test(id)) return {ok:false,why:'Must be exactly 9 digits'}; if(!stdLuhnValid(id)) return {ok:false,why:'Checksum mismatch'}; return {ok:true,info:{'Check Digit':id[8],Algorithm:'Standard Luhn ✓'}}; }
  },
  SZ: { name:'Eswatini', flag:'🇸🇿', label:'National ID', desc:'10-digit · YYMMDD + SEQ + Luhn',
    generate() { const {yr,mo,dy}=rndDate(); const core=`${pad(yr%100)}${pad(mo)}${pad(dy)}${pad(rand(0,999),3)}`; const c=stdLuhnDigit(core); return {id:core+c,info:{'Date of Birth':`${pad(dy)}/${pad(mo)}/${yr}`,'Check Digit':String(c),Algorithm:'Standard Luhn'}}; },
    validate(id) { id=id.trim(); if(!/^\d{10}$/.test(id)) return {ok:false,why:'Must be exactly 10 digits'}; if(!stdLuhnValid(id)) return {ok:false,why:'Checksum mismatch'}; return {ok:true,info:{'Check Digit':id[9],Algorithm:'Standard Luhn ✓'}}; }
  },
  ZM: { name:'Zambia', flag:'🇿🇲', label:'NRC', desc:'NNNNNN/NN/N · Standard Luhn',
    generate() { const ser=pad(rand(0,999999),6),di=pad(rand(1,99)); const c=stdLuhnDigit(ser+di); return {id:`${ser}/${di}/${c}`,info:{Serial:ser,District:di,Check:String(c),Algorithm:'Standard Luhn'}}; },
    validate(id) { const cl=id.replace(/\//g,'').trim(); if(!/^\d{9}$/.test(cl)) return {ok:false,why:'Format: NNNNNN/NN/N'}; if(stdLuhnDigit(cl.slice(0,8))!==+cl[8]) return {ok:false,why:'Checksum mismatch'}; return {ok:true,info:{Serial:cl.slice(0,6),District:cl.slice(6,8),Check:cl[8]}}; }
  },
  ZW: { name:'Zimbabwe', flag:'🇿🇼', label:'National ID', desc:'DD-NNNNNNNXNN · Structural',
    generate() { const di=pad(rand(1,99)),ser=pad(rand(0,9999999),7); const L='ABCDEFGHJKLMNPQRSTUVWXYZ'[rand(0,22)],sq=pad(rand(0,99)); return {id:`${di}-${ser}${L}${sq}`,info:{'District Code':di,Serial:ser,'Province Letter':L,Sequence:sq}}; },
    validate(id) { const m=id.trim().match(/^(\d{2})-(\d{7})([A-Z])(\d{2})$/); if(!m) return {ok:false,why:'Format: DD-NNNNNNNXNN'}; return {ok:true,info:{District:m[1],Serial:m[2],'Province Letter':m[3],Sequence:m[4]}}; }
  },
  KE: { name:'Kenya', flag:'🇰🇪', label:'National ID', desc:'8-digit · Standard Luhn',
    generate() { const p=rndD(7); const c=stdLuhnDigit(p); return {id:p+c,info:{'Check Digit':String(c),Algorithm:'Standard Luhn'}}; },
    validate(id) { id=id.trim(); if(!/^\d{7,8}$/.test(id)) return {ok:false,why:'Must be 7 or 8 digits'}; if(id.length===8&&!stdLuhnValid(id)) return {ok:false,why:'Checksum mismatch'}; return {ok:true,info:{Length:`${id.length} digits`,Type:'Kenya National ID'}}; }
  },
  GH: { name:'Ghana', flag:'🇬🇭', label:'Ghana Card', desc:'GHA-NNNNNNNNN-N · Standard Luhn',
    generate() { const p=rndD(9); const c=stdLuhnDigit(p); return {id:`GHA-${p}-${c}`,info:{Prefix:'GHA',Serial:p,Check:String(c),Algorithm:'Standard Luhn'}}; },
    validate(id) { const m=id.trim().match(/^GHA-(\d{9})-(\d)$/); if(!m) return {ok:false,why:'Format: GHA-NNNNNNNNN-N'}; if(stdLuhnDigit(m[1])!==+m[2]) return {ok:false,why:'Checksum mismatch'}; return {ok:true,info:{Country:'Ghana',Serial:m[1],'Check Digit':m[2]}}; }
  },
  US: { name:'United States', flag:'🇺🇸', label:'SSN', desc:'AAA-GG-SSSS · Structural',
    generate() { let a=rand(1,899); if(a===666)a=667; const g=rand(1,99),s=rand(1,9999); return {id:`${pad(a,3)}-${pad(g,2)}-${pad(s,4)}`,info:{Area:pad(a,3),Group:pad(g,2),Serial:pad(s,4),Note:'Dummy — test only'}}; },
    validate(id) { const m=id.trim().match(/^(\d{3})-(\d{2})-(\d{4})$/); if(!m) return {ok:false,why:'Format: AAA-GG-SSSS'}; const a=+m[1]; if(a===0||a===666||a>899) return {ok:false,why:`Invalid area: ${m[1]}`}; if(+m[2]===0) return {ok:false,why:'Group cannot be 00'}; if(+m[3]===0) return {ok:false,why:'Serial cannot be 0000'}; return {ok:true,info:{Area:m[1],Group:m[2],Serial:m[3],Note:'Structural check passed'}}; }
  },
  GB: { name:'United Kingdom', flag:'🇬🇧', label:'NI Number', desc:'AA 999999 A · HMRC rules',
    generate() { const B1='DFIQUV',B2='DFIOQUV',BP=['BG','GB','NK','KN','NT','TN','ZZ']; let l1,l2; do{l1=String.fromCharCode(65+rand(0,25));l2=String.fromCharCode(65+rand(0,25));}while(B1.includes(l1)||B2.includes(l2)||BP.includes(l1+l2)); const d=rndD(6),s='ABCD'[rand(0,3)]; return {id:`${l1}${l2} ${d} ${s}`,info:{Prefix:l1+l2,Serial:d,Suffix:s,Type:'NI Number'}}; },
    validate(id) { const c=id.replace(/\s/g,'').toUpperCase(); if(!/^[A-Z]{2}\d{6}[A-D]$/.test(c)) return {ok:false,why:'Format: AA999999A (suffix A–D)'}; const B1='DFIQUV',B2='DFIOQUV',BP=['BG','GB','NK','KN','NT','TN','ZZ']; if(B1.includes(c[0])) return {ok:false,why:`Invalid first letter: ${c[0]}`}; if(B2.includes(c[1])) return {ok:false,why:`Invalid second letter: ${c[1]}`}; if(BP.includes(c.slice(0,2))) return {ok:false,why:`Disallowed prefix: ${c.slice(0,2)}`}; return {ok:true,info:{Prefix:c.slice(0,2),Serial:c.slice(2,8),Suffix:c[8]}}; }
  },
  CN: { name:'China', flag:'🇨🇳', label:'Resident ID', desc:'18-char · ISO 7064 Mod 11-2',
    generate() { const REGS=['110105','310110','440305','330106','210102','510104','440112','500101']; const reg=REGS[rand(0,REGS.length-1)]; const {yr,mo,dy}=rndDate(1950,2003); const seq=pad(rand(1,999),3); const f17=reg+`${yr}${pad(mo)}${pad(dy)}`+seq; const ck=cnCheck(f17); return {id:f17+ck,info:{'Region Code':reg,'Date of Birth':`${pad(dy)} ${MONTHS[mo-1]} ${yr}`,Gender:+seq%2!==0?'Male':'Female',Sequence:seq,Check:ck,Algorithm:'ISO 7064 Mod 11-2'}}; },
    validate(id) { id=id.trim().toUpperCase(); if(!/^\d{17}[\dX]$/.test(id)) return {ok:false,why:'Must be 18 chars: 17 digits + digit or X'}; if(cnCheck(id.slice(0,17))!==id[17]) return {ok:false,why:'Checksum mismatch (ISO 7064 Mod 11-2)'}; const yr=+id.slice(6,10),mo=+id.slice(10,12),dy=+id.slice(12,14); if(mo<1||mo>12) return {ok:false,why:'Invalid birth month'}; return {ok:true,info:{'Region Code':id.slice(0,6),'Date of Birth':`${pad(dy)} ${MONTHS[mo-1]} ${yr}`,Gender:+id.slice(14,17)%2!==0?'Male':'Female',Check:id[17],Algorithm:'ISO 7064 ✓'}}; }
  },
  CD: { name:'Congo DRC', flag:'🇨🇩', label:"Carte d'Identité", desc:'11-digit · Province + Serial · Standard Luhn',
    generate() { const prov=pad(rand(1,26)); const partial=prov+rndD(8); const c=stdLuhnDigit(partial); return {id:partial+c,info:{'Province Code':prov,Serial:partial.slice(2),'Check Digit':String(c),Algorithm:'Standard Luhn'}}; },
    validate(id) { id=id.trim(); if(!/^\d{11}$/.test(id)) return {ok:false,why:'Must be exactly 11 digits'}; if(!stdLuhnValid(id)) return {ok:false,why:'Checksum mismatch'}; return {ok:true,info:{'Province Code':id.slice(0,2),'Check Digit':id[10],Algorithm:'Standard Luhn ✓'}}; }
  },
  NG: { name:'Nigeria', flag:'🇳🇬', label:'NIN', desc:'11-digit · Standard Luhn',
    generate() { const p=rndD(10); const c=stdLuhnDigit(p); return {id:p+c,info:{'Check Digit':String(c),Algorithm:'Standard Luhn'}}; },
    validate(id) { id=id.trim(); if(!/^\d{11}$/.test(id)) return {ok:false,why:'Must be exactly 11 digits'}; if(!stdLuhnValid(id)) return {ok:false,why:'Checksum mismatch'}; return {ok:true,info:{'Check Digit':id[10],Algorithm:'Standard Luhn ✓'}}; }
  },
};

// ─────────────────────────────────────────────────────
// PROFILE CHECK ENGINE
// ─────────────────────────────────────────────────────
const SADC = ['South Africa','Botswana','Eswatini','Swaziland','Zambia','Zimbabwe',
  'Mozambique','Namibia','Lesotho','Tanzania','Angola','DRC','Congo','Malawi',
  'Madagascar','Mauritius','Seychelles','Comoros'];

const STATUS_LABELS = { citizen:'SA Citizen', pr:'Permanent Resident', foreign:'Foreign National' };

function profileCheck({ docType, docNum, claimedStatus, originCountry }) {
  const num = docNum.trim();

  // ── SA ID ────────────────────────────────────
  if (docType === 'sa_id') {
    const v = COUNTRIES.ZA.validate(num);
    if (!v.ok) return { result:'reject', reason: `Invalid SA ID — ${v.why}`, foreign:null, visaRequired:null, details:{} };

    const cDigit = +num[10]; // 0=citizen 1=PR
    const aDigit = +num[11]; // 8=historically foreign-national marker
    const idStatus = cDigit === 0 ? 'citizen' : 'pr';
    const idStatusLabel = cDigit === 0 ? 'SA Citizen (C=0)' : 'Permanent Resident (C=1)';

    // Claimed "Foreign National" with SA ID → reject
    if (claimedStatus === 'foreign') {
      return {
        result: 'reject',
        reason: 'Foreign nationals do not hold South African Identity Documents. A valid passport should be presented.',
        foreign: true, visaRequired: true,
        details: { 'Document Type': 'SA ID', 'ID Decodes As': idStatusLabel, 'Claimed': 'Foreign National', 'Resolution': 'Present foreign passport instead' }
      };
    }

    // Mismatch
    if (claimedStatus !== idStatus) {
      const conflict = idStatus === 'pr'
        ? `ID digit 11 = ${cDigit} encodes Permanent Resident, not Citizen`
        : `ID digit 11 = ${cDigit} encodes SA Citizen, not Permanent Resident`;
      return {
        result: 'conflict',
        reason: conflict,
        foreign: idStatus === 'pr',
        visaRequired: false,
        details: {
          ...v.info,
          'C Digit (pos 11)': `${cDigit} → ${idStatusLabel}`,
          'A Digit (pos 12)': `${aDigit}${aDigit === 8 ? ' (foreign-origin marker)' : ''}`,
          'Claimed Status': STATUS_LABELS[claimedStatus],
          'ID Status': idStatusLabel,
          'Action': 'Reject — status mismatch'
        }
      };
    }

    // Accept — matching
    const isForeign = idStatus === 'pr';
    return {
      result: 'accept',
      reason: isForeign
        ? 'Permanent Resident confirmed. No visa required — residency rights active.'
        : 'SA Citizen confirmed. Full local status.',
      foreign: isForeign,
      visaRequired: false,
      details: {
        ...v.info,
        'C Digit (pos 11)': `${cDigit} → ${idStatusLabel}`,
        'A Digit (pos 12)': `${aDigit}${aDigit === 8 ? ' (foreign-origin marker)' : ''}`,
        'Foreign National': isForeign ? 'Yes' : 'No',
        'Visa Required': 'No',
        'Local Status': isForeign ? 'Resident (no visa)' : 'Citizen'
      }
    };
  }

  // ── SA PASSPORT ──────────────────────────────
  if (docType === 'sa_passport') {
    const clean = num.replace(/\s/g, '').toUpperCase();
    if (!/^[A-Z]\d{8}$/.test(clean)) {
      return { result:'reject', reason:'Invalid SA Passport format — expected: Letter + 8 digits (e.g. A12345678)', foreign:null, visaRequired:null, details:{} };
    }
    if (claimedStatus === 'foreign') {
      return { result:'conflict', reason:'SA Passport holders are South African citizens. They cannot be classified as Foreign Nationals.', foreign:false, visaRequired:false, details:{'Document':'SA Passport','Claimed':'Foreign National','Resolution':'Update claim to SA Citizen'} };
    }
    if (claimedStatus === 'pr') {
      return { result:'conflict', reason:'SA Passports are issued to citizens only. Permanent Residents do not qualify for SA Passports.', foreign:true, visaRequired:false, details:{'Document':'SA Passport','Claimed':'Permanent Resident','Resolution':'Verify — PR holders present SA ID and foreign passport'} };
    }
    return {
      result: 'accept', reason: 'SA Passport holder confirmed as SA Citizen.',
      foreign: false, visaRequired: false,
      details: { 'Document': 'SA Passport', 'Passport No': clean, 'Foreign National': 'No', 'Visa Required': 'N/A', 'Status': 'SA Citizen' }
    };
  }

  // ── FOREIGN PASSPORT ─────────────────────────
  if (docType === 'foreign_passport') {
    const clean = num.replace(/\s/g, '').toUpperCase();
    if (clean.length < 6 || clean.length > 12 || !/^[A-Z0-9]+$/.test(clean)) {
      return { result:'reject', reason:'Passport number must be 6–12 alphanumeric characters', foreign:null, visaRequired:null, details:{} };
    }
    if (claimedStatus === 'citizen') {
      return { result:'conflict', reason:'Foreign passport holder cannot claim SA Citizenship without an SA Identity Document.', foreign:true, visaRequired:true, details:{'Resolution':'Present valid SA ID to substantiate citizenship claim'} };
    }
    if (claimedStatus === 'pr') {
      return { result:'conflict', reason:'Permanent Residents must present their SA Identity Document (not a foreign passport alone) to confirm PR status.', foreign:true, visaRequired:false, details:{'Resolution':'Present SA ID alongside foreign passport for PR verification'} };
    }
    const country = (originCountry || '').trim();
    const isSADC = SADC.some(c => country.toLowerCase().includes(c.toLowerCase()));
    return {
      result: 'accept',
      reason: isSADC
        ? `Foreign National — SADC member state. Visa exemptions may apply under bilateral agreements.`
        : `Foreign National confirmed. Standard visa and immigration requirements apply.`,
      foreign: true,
      visaRequired: !isSADC,
      details: {
        'Document': 'Foreign Passport',
        'Passport No': clean,
        'Origin Country': country || 'Not specified',
        'Region': isSADC ? 'SADC (regional)' : 'International',
        'Foreign National': 'Yes',
        'Visa Required': isSADC ? 'Possibly exempt (verify)' : 'Yes',
        'Status': 'Foreign National'
      }
    };
  }

  return { result:'reject', reason:'Unknown document type', foreign:null, visaRequired:null, details:{} };
}

// ─────────────────────────────────────────────────────
// SAMPLE PROFILES  (pre-loaded)
// ─────────────────────────────────────────────────────
const SAMPLE_PROFILES = [
  { label:'PR Holder (valid)',     docType:'sa_id',          docNum:'9001019394187', claimedStatus:'pr',      originCountry:'' },
  { label:'Citizen (valid)',       docType:'sa_id',          docNum:'9001016607086', claimedStatus:'citizen', originCountry:'' },
  { label:'Status mismatch',       docType:'sa_id',          docNum:'9001019394187', claimedStatus:'citizen', originCountry:'' },
  { label:'SA Passport (citizen)', docType:'sa_passport',    docNum:'A12345678',     claimedStatus:'citizen', originCountry:'' },
  { label:'SADC visitor',          docType:'foreign_passport',docNum:'BW1234567',    claimedStatus:'foreign', originCountry:'Botswana' },
  { label:'International visitor', docType:'foreign_passport',docNum:'UK9876543',    claimedStatus:'foreign', originCountry:'United Kingdom' },
];

// ─────────────────────────────────────────────────────
// ICONS
// ─────────────────────────────────────────────────────
const IconCopy = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>;
const IconCheck = ({ size = 14 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
const IconZap = ({ size = 14 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
const IconShield = ({ size = 14 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>;
const IconUser = ({ size = 14 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const IconTrash = ({ size = 13 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>;
const IconChevron = ({ open }) => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}><polyline points="6 9 12 15 18 9"/></svg>;

// ─────────────────────────────────────────────────────
// RESULT BADGE
// ─────────────────────────────────────────────────────
const RESULT_STYLES = {
  accept:   { bg:'#e6f4ea', border:'#ceead6', color:'#1e8e3e', label:'Accept' },
  reject:   { bg:'#fce8e6', border:'#f5c6c5', color:'#c5221f', label:'Reject' },
  conflict: { bg:'#fef3e2', border:'#fce1b2', color:'#b06000', label:'Conflict' },
};
function ResultBadge({ result }) {
  const s = RESULT_STYLES[result] || RESULT_STYLES.reject;
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'3px 10px', borderRadius:100, fontSize:11, fontWeight:600, letterSpacing:'0.04em', background:s.bg, border:`1px solid ${s.border}`, color:s.color }}>
      {result === 'accept' && <IconCheck size={11} />}
      {result === 'conflict' && '⚡'}
      {result === 'reject' && '✕'}
      {s.label.toUpperCase()}
    </span>
  );
}

// ─────────────────────────────────────────────────────
// EXPANDABLE ROW for the history table
// ─────────────────────────────────────────────────────
function HistoryRow({ entry, idx, onRemove }) {
  const [open, setOpen] = useState(false);
  const rs = RESULT_STYLES[entry.result] || RESULT_STYLES.reject;
  return (
    <>
      <tr style={{ background: idx%2===0 ? '#fff' : '#f8f9fa', cursor:'pointer' }} onClick={() => setOpen(o => !o)}>
        <td style={td}><span style={{ color:'#9aa0a6', fontSize:11 }}>#{idx+1}</span> {entry.profileName || <span style={{color:'#bdc1c6'}}>—</span>}</td>
        <td style={td}><DocTypeChip type={entry.docType} /></td>
        <td style={{ ...td, fontFamily:"'Roboto Mono',monospace", fontSize:12, color:'#1a73e8' }}>{entry.docNum}</td>
        <td style={td}>{STATUS_LABELS[entry.claimedStatus]}</td>
        <td style={td}><ResultBadge result={entry.result} /></td>
        <td style={td}><ForeignBadge foreign={entry.foreign} /></td>
        <td style={td}><VisaBadge required={entry.visaRequired} /></td>
        <td style={{ ...td, display:'flex', alignItems:'center', gap:8 }}>
          <IconChevron open={open} />
          <button className="gbtn" onClick={e=>{e.stopPropagation();onRemove(idx);}} style={{ ...st.gBtn, padding:'3px 7px', fontSize:11, color:'#ea4335' }}><IconTrash /></button>
        </td>
      </tr>
      {open && (
        <tr style={{ background: rs.bg }}>
          <td colSpan={8} style={{ padding:'12px 16px', borderBottom:'1px solid #e8eaed' }}>
            <div style={{ fontSize:12, color: rs.color, fontWeight:500, marginBottom:8 }}>{entry.reason}</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px,1fr))', gap:'8px 20px' }}>
              {Object.entries(entry.details).map(([k,v]) => (
                <div key={k} style={{ display:'flex', flexDirection:'column', gap:1 }}>
                  <span style={{ fontSize:10, color:'#9aa0a6', textTransform:'uppercase', letterSpacing:'0.08em', fontWeight:500 }}>{k}</span>
                  <span style={{ fontSize:12, color:'#3c4043' }}>{v}</span>
                </div>
              ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function DocTypeChip({ type }) {
  const labels = { sa_id:'SA ID', sa_passport:'SA Passport', foreign_passport:'Foreign Passport' };
  const colors = { sa_id:['#e8f0fe','#1a73e8'], sa_passport:['#e6f4ea','#1e8e3e'], foreign_passport:['#f1f3f4','#5f6368'] };
  const [bg, color] = colors[type] || colors.foreign_passport;
  return <span style={{ background:bg, color, fontSize:10, fontWeight:600, padding:'2px 8px', borderRadius:100, letterSpacing:'0.04em' }}>{labels[type]||type}</span>;
}
function ForeignBadge({ foreign }) {
  if (foreign === null) return <span style={{ color:'#bdc1c6', fontSize:12 }}>—</span>;
  return <span style={{ fontSize:12, fontWeight:500, color: foreign?'#b06000':'#1e8e3e' }}>{foreign?'Yes':'No'}</span>;
}
function VisaBadge({ required }) {
  if (required === null) return <span style={{ color:'#bdc1c6', fontSize:12 }}>—</span>;
  if (required === 'possibly') return <span style={{ fontSize:12, color:'#b06000', fontWeight:500 }}>Maybe</span>;
  return <span style={{ fontSize:12, fontWeight:500, color: required?'#c5221f':'#1e8e3e' }}>{required?'Required':'Not Required'}</span>;
}

const td = { padding:'10px 12px', fontSize:13, color:'#3c4043', borderBottom:'1px solid #f1f3f4', verticalAlign:'middle' };

// ─────────────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────────────
export default function IDForge() {
  const [sel, setSel]         = useState('ZA');
  const [tab, setTab]         = useState('gen');
  const [count, setCount]     = useState(1);
  const [gender, setGender]   = useState('random');
  const [cit, setCit]         = useState('SA');
  const [results, setResults] = useState([]);
  const [vinput, setVinput]   = useState('');
  const [vresult, setVresult] = useState(null);
  const [copied, setCopied]   = useState(null);

  // Profile state
  const [pName, setPName]         = useState('');
  const [pDocType, setPDocType]   = useState('sa_id');
  const [pDocNum, setPDocNum]     = useState('');
  const [pClaimed, setPClaimed]   = useState('citizen');
  const [pCountry, setPCountry]   = useState('');
  const [pLiveResult, setPLiveResult] = useState(null);
  const [pHistory, setPHistory]   = useState([]);

  const cfg = COUNTRIES[sel];

  const generate = () => setResults(Array.from({ length: count }, () => cfg.generate({ g: gender, ci: cit })));
  const validate = () => { if (vinput.trim()) setVresult(cfg.validate(vinput)); };
  const copy = (text, key) => { navigator.clipboard?.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 2000); };

  const runProfileCheck = () => {
    if (!pDocNum.trim()) return;
    const r = profileCheck({ docType: pDocType, docNum: pDocNum, claimedStatus: pClaimed, originCountry: pCountry });
    setPLiveResult(r);
    setPHistory(h => [{ profileName: pName, docType: pDocType, docNum: pDocNum.trim(), claimedStatus: pClaimed, originCountry: pCountry, ...r }, ...h]);
  };

  const loadSample = (s) => {
    setPDocType(s.docType);
    setPDocNum(s.docNum);
    setPClaimed(s.claimedStatus);
    setPCountry(s.originCountry);
    setPLiveResult(null);
  };

  const SA_SAMPLES = ['8605065397083','8001015009087','7009305800085'];

  const TABS = [
    ['gen', IconZap, 'Generate'],
    ['val', IconShield, 'Validate'],
    ['profile', IconUser, 'Profile Check'],
  ];

  return (
    <div style={st.root}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
        .c-chip:hover  { background:#e8f0fe !important; color:#1a73e8 !important; }
        .c-chip.on     { background:#e8f0fe !important; color:#1967d2 !important; font-weight:500; }
        .opt-ch:hover  { border-color:#1a73e8 !important; color:#1a73e8 !important; }
        .opt-ch.on     { background:#e8f0fe !important; border-color:#1a73e8 !important; color:#1967d2 !important; font-weight:500; }
        .id-card:hover { box-shadow:0 1px 3px rgba(60,64,67,.2),0 4px 12px rgba(60,64,67,.15) !important; }
        .pbtn:hover    { background:#1558b0 !important; }
        .pbtn:active   { background:#0f4a9e !important; }
        .gbtn:hover    { background:#f1f3f4 !important; }
        .tab:hover     { background:#f8f9fa !important; }
        input:focus, select:focus { border-color:#1a73e8 !important; box-shadow:0 0 0 2px rgba(26,115,232,.2) !important; outline:none; }
        .samp:hover    { background:#f1f3f4 !important; border-color:#adb5bd !important; }
        .doc-chip:hover { border-color:#1a73e8 !important; }
        .doc-chip.on   { border-color:#1a73e8 !important; background:#e8f0fe !important; color:#1967d2 !important; }
        tbody tr:hover td { background:rgba(26,115,232,.03) !important; }
        ::-webkit-scrollbar { width:5px; height:5px; }
        ::-webkit-scrollbar-thumb { background:#dadce0; border-radius:4px; }
      `}</style>

      {/* TOP BAR */}
      <header style={st.topbar}>
        <div style={st.brand}>
          <div style={st.brandMark}><IconShield size={18}/></div>
          <div>
            <div style={st.brandName}>ID Forge</div>
            <div style={st.brandSub}>Generator · Validator · Profile Checker</div>
          </div>
        </div>
        <span style={st.badge}>For Testing Only</span>
      </header>

      {/* BODY */}
      <div style={st.body}>

        {/* SIDEBAR */}
        <nav style={st.sidebar}>
          <div style={st.sideLabel}>Country</div>
          {Object.entries(COUNTRIES).map(([k, v]) => (
            <button key={k} className={`c-chip${sel===k?' on':''}`}
              onClick={() => { setSel(k); setResults([]); setVresult(null); }}
              style={st.cChip}>
              <div className="c-active-bar" style={{ ...st.activeBar, opacity:sel===k?1:0 }} />
              <span style={{ fontSize:17 }}>{v.flag}</span>
              <div>
                <div style={{ fontSize:13, lineHeight:1.3, color:'inherit' }}>{v.name}</div>
                <div style={{ fontSize:11, color:'#9aa0a6', marginTop:1 }}>{v.label}</div>
              </div>
            </button>
          ))}
        </nav>

        {/* MAIN */}
        <main style={st.main}>

          {/* Country strip */}
          <div style={st.strip}>
            <span style={{ fontSize:30 }}>{cfg.flag}</span>
            <div>
              <div style={st.stripTitle}>{cfg.name}</div>
              <div style={st.stripMeta}>{cfg.desc}</div>
            </div>
          </div>

          {/* Tab bar */}
          <div style={st.tabBar}>
            {TABS.map(([k, Icon, lbl]) => (
              <button key={k} className="tab" onClick={() => setTab(k)} style={{
                ...st.tab,
                color: tab===k ? '#1a73e8' : '#5f6368',
                borderBottom: tab===k ? '2px solid #1a73e8' : '2px solid transparent',
                fontWeight: tab===k ? 500 : 400,
              }}>
                <Icon size={14}/>{lbl}
              </button>
            ))}
          </div>

          {/* ═══ GENERATE ═══ */}
          {tab === 'gen' && (
            <div style={st.card}>
              <div style={st.optRow}>
                <div style={st.optGroup}>
                  <div style={st.optLabel}>Number of IDs</div>
                  <div style={st.chipRow}>
                    {[1,3,5,10].map(n => (
                      <button key={n} className={`opt-ch${count===n?' on':''}`} onClick={() => setCount(n)} style={st.optChip}>{n}</button>
                    ))}
                  </div>
                </div>
                {sel === 'ZA' && (<>
                  <div style={st.vDiv}/>
                  <div style={st.optGroup}>
                    <div style={st.optLabel}>Gender</div>
                    <div style={st.chipRow}>
                      {[['random','Random'],['M','Male'],['F','Female']].map(([v,lbl]) => (
                        <button key={v} className={`opt-ch${gender===v?' on':''}`} onClick={() => setGender(v)} style={st.optChip}>{lbl}</button>
                      ))}
                    </div>
                  </div>
                  <div style={st.vDiv}/>
                  <div style={st.optGroup}>
                    <div style={st.optLabel}>Citizenship</div>
                    <div style={st.chipRow}>
                      {[['SA','SA Citizen'],['PR','Perm. Resident'],['rand','Random']].map(([v,lbl]) => (
                        <button key={v} className={`opt-ch${cit===v?' on':''}`} onClick={() => setCit(v)} style={st.optChip}>{lbl}</button>
                      ))}
                    </div>
                  </div>
                </>)}
              </div>
              <button className="pbtn" onClick={generate} style={st.pBtn}>
                <IconZap size={15}/>Generate {count} {cfg.label}{count>1?'s':''}
              </button>
              {results.length > 0 ? (
                <div style={{ marginTop:24 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
                    <span style={st.resultsLabel}>{results.length} result{results.length>1?'s':''}</span>
                    {results.length > 1 && (
                      <button className="gbtn" onClick={() => copy(results.map(r=>r.id).join('\n'),'all')} style={st.gBtn}>
                        {copied==='all' ? <><IconCheck/>Copied</> : <><IconCopy/>Copy all IDs</>}
                      </button>
                    )}
                  </div>
                  <div style={st.grid}>
                    {results.map((r,i) => (
                      <div key={i} className="id-card" style={st.idCard}>
                        <div style={st.idTop}>
                          <span style={st.idNum}>{r.id}</span>
                          <button className="gbtn" onClick={() => copy(r.id,i)} style={{ ...st.gBtn, padding:'5px 9px', minWidth:70, justifyContent:'center' }}>
                            {copied===i ? <><IconCheck/>Copied</> : <><IconCopy/>Copy</>}
                          </button>
                        </div>
                        <div style={st.rule}/>
                        <div style={st.infoGrid}>
                          {Object.entries(r.info).map(([k,v]) => (
                            <div key={k} style={st.infoItem}>
                              <span style={st.iKey}>{k}</span>
                              <span style={st.iVal}>{v}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={st.empty}>
                  <span style={{ fontSize:36, opacity:.2 }}>{cfg.flag}</span>
                  <p style={{ color:'#9aa0a6', fontSize:14, marginTop:10 }}>Configure options above and click Generate</p>
                </div>
              )}
            </div>
          )}

          {/* ═══ VALIDATE ═══ */}
          {tab === 'val' && (
            <div style={st.card}>
              <div style={st.fieldLabel}>Enter {cfg.label}</div>
              <div style={st.inputRow}>
                <input value={vinput} onChange={e=>{setVinput(e.target.value);setVresult(null);}} onKeyDown={e=>e.key==='Enter'&&validate()} placeholder={`Paste or type a ${cfg.label}…`} style={st.input} spellCheck={false} autoComplete="off"/>
                <button className="pbtn" onClick={validate} style={{ ...st.pBtn, width:'auto', padding:'0 24px', flexShrink:0 }}>
                  <IconShield size={14}/>Validate
                </button>
              </div>
              {sel === 'ZA' && (
                <div style={{ marginTop:18 }}>
                  <div style={st.optLabel}>Quick test — known valid SA IDs</div>
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop:8 }}>
                    {SA_SAMPLES.map(id => (
                      <button key={id} className="samp" onClick={() => { setVinput(id); setVresult(null); }} style={st.samp}>{id}</button>
                    ))}
                  </div>
                </div>
              )}
              {vresult ? (
                <div style={{ ...st.resultBox, borderColor:vresult.ok?'#ceead6':'#f5c6c5', background:vresult.ok?'#e6f4ea':'#fce8e6', marginTop:22 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, color:vresult.ok?'#1e8e3e':'#c5221f', fontWeight:500, fontSize:15 }}>
                    {vresult.ok ? <IconCheck size={16}/> : <span style={{ fontSize:16 }}>✕</span>}
                    {vresult.ok ? 'Valid — passed all checks' : 'Invalid ID number'}
                  </div>
                  {vresult.ok ? (
                    <div style={{ ...st.infoGrid, marginTop:14 }}>
                      {Object.entries(vresult.info).map(([k,v]) => (
                        <div key={k} style={st.infoItem}>
                          <span style={st.iKey}>{k}</span>
                          <span style={st.iVal}>{v}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ marginTop:8, fontSize:13, color:'#c5221f' }}>{vresult.why}</p>
                  )}
                </div>
              ) : (
                <div style={st.empty}>
                  <p style={{ color:'#9aa0a6', fontSize:14 }}>Enter an ID number and press Validate or ↵ Enter</p>
                </div>
              )}
            </div>
          )}

          {/* ═══ PROFILE CHECK ═══ */}
          {tab === 'profile' && (
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

              {/* Info banner */}
              <div style={st.infoBanner}>
                <div style={{ fontWeight:500, color:'#1a73e8', marginBottom:4, fontSize:13 }}>SA Residency Status Check</div>
                <div style={{ fontSize:12, color:'#5f6368', lineHeight:1.6 }}>
                  Determines whether a person is an SA Citizen, Permanent Resident, or Foreign National based on their document.
                  For SA IDs: digit 11 (C) encodes <strong>0 = Citizen</strong>, <strong>1 = Permanent Resident</strong>.
                  Digit 12 (A) = 8 historically marks foreign-national origin.
                </div>
              </div>

              {/* Form card */}
              <div style={st.card}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:18 }}>
                  <div style={{ fontSize:15, fontWeight:500 }}>Check a Profile</div>
                  <div style={{ fontSize:11, color:'#9aa0a6' }}>Quick samples ↓</div>
                </div>

                {/* Sample pills */}
                <div style={{ display:'flex', gap:6, flexWrap:'wrap', marginBottom:20, paddingBottom:18, borderBottom:'1px solid #f1f3f4' }}>
                  {SAMPLE_PROFILES.map((s,i) => {
                    const preview = profileCheck({ docType:s.docType, docNum:s.docNum, claimedStatus:s.claimedStatus, originCountry:s.originCountry });
                    const rs = RESULT_STYLES[preview.result];
                    return (
                      <button key={i} className="samp" onClick={() => loadSample(s)} style={{ ...st.samp, display:'flex', alignItems:'center', gap:6 }}>
                        <span style={{ fontSize:11 }}>{s.label}</span>
                        <span style={{ fontSize:10, fontWeight:600, color:rs.color }}>{rs.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                  {/* Profile name */}
                  <div style={st.field}>
                    <label style={st.fieldLabel}>Profile Label <span style={{ color:'#9aa0a6', fontWeight:400 }}>(optional)</span></label>
                    <input value={pName} onChange={e=>setPName(e.target.value)} placeholder="e.g. Applicant A" style={st.input}/>
                  </div>

                  {/* Document type */}
                  <div style={st.field}>
                    <label style={st.fieldLabel}>Document Type</label>
                    <div style={{ display:'flex', gap:6 }}>
                      {[['sa_id','SA ID'],['sa_passport','SA Passport'],['foreign_passport','Foreign Passport']].map(([v,lbl]) => (
                        <button key={v} className={`doc-chip${pDocType===v?' on':''}`} onClick={()=>{setPDocType(v);setPLiveResult(null);}}
                          style={{ flex:1, padding:'8px 4px', border:'1px solid #dadce0', borderRadius:6, background:'#fff', cursor:'pointer', fontSize:11, fontWeight:pDocType===v?500:400, color:pDocType===v?'#1967d2':'#5f6368', transition:'all .12s', fontFamily:"'Roboto',sans-serif", textAlign:'center' }}>
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Document number */}
                  <div style={st.field}>
                    <label style={st.fieldLabel}>
                      {pDocType === 'sa_id' ? 'SA ID Number (13 digits)' : pDocType === 'sa_passport' ? 'SA Passport No (e.g. A12345678)' : 'Passport Number'}
                    </label>
                    <input value={pDocNum} onChange={e=>{setPDocNum(e.target.value);setPLiveResult(null);}} onKeyDown={e=>e.key==='Enter'&&runProfileCheck()}
                      placeholder={pDocType==='sa_id'?'e.g. 9001019394187':pDocType==='sa_passport'?'e.g. A12345678':'e.g. UK9876543'}
                      style={{ ...st.input, fontFamily:"'Roboto Mono',monospace" }} spellCheck={false} autoComplete="off"/>
                  </div>

                  {/* Claimed status */}
                  <div style={st.field}>
                    <label style={st.fieldLabel}>Claimed Status</label>
                    <div style={{ display:'flex', gap:6 }}>
                      {[['citizen','SA Citizen'],['pr','Perm. Resident'],['foreign','Foreign National']].map(([v,lbl]) => (
                        <button key={v} className={`opt-ch${pClaimed===v?' on':''}`} onClick={()=>{setPClaimed(v);setPLiveResult(null);}}
                          style={{ ...st.optChip, flex:1, textAlign:'center' }}>{lbl}</button>
                      ))}
                    </div>
                  </div>

                  {/* Country of origin — only for foreign passport */}
                  {pDocType === 'foreign_passport' && (
                    <div style={{ ...st.field, gridColumn:'1/-1' }}>
                      <label style={st.fieldLabel}>Country of Origin</label>
                      <input value={pCountry} onChange={e=>{setPCountry(e.target.value);setPLiveResult(null);}} placeholder="e.g. Botswana, Zimbabwe, United Kingdom…" style={st.input}/>
                      <div style={{ fontSize:11, color:'#9aa0a6', marginTop:4 }}>SADC countries may qualify for visa exemptions under bilateral agreements.</div>
                    </div>
                  )}
                </div>

                <div style={{ display:'flex', gap:10, marginTop:20, paddingTop:18, borderTop:'1px solid #f1f3f4' }}>
                  <button className="pbtn" onClick={runProfileCheck} style={{ ...st.pBtn, width:'auto', padding:'0 28px' }}>
                    <IconUser size={14}/>Run Profile Check
                  </button>
                  <button className="gbtn" onClick={() => { setPName(''); setPDocNum(''); setPCountry(''); setPLiveResult(null); }} style={st.gBtn}>
                    Clear
                  </button>
                </div>

                {/* Live result */}
                {pLiveResult && (() => {
                  const rs = RESULT_STYLES[pLiveResult.result];
                  return (
                    <div style={{ marginTop:20, border:`1px solid ${rs.border}`, borderRadius:10, padding:'16px 20px', background:rs.bg }}>
                      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
                        <ResultBadge result={pLiveResult.result}/>
                        <span style={{ fontSize:14, color:rs.color, fontWeight:500 }}>{pLiveResult.reason}</span>
                      </div>
                      <div style={{ display:'flex', gap:16, flexWrap:'wrap', marginBottom: Object.keys(pLiveResult.details).length ? 12 : 0 }}>
                        <div style={st.statPill}>
                          <span style={st.iKey}>Foreign National</span>
                          <span style={{ fontSize:13, fontWeight:500, color: pLiveResult.foreign===null?'#9aa0a6':pLiveResult.foreign?'#b06000':'#1e8e3e' }}>
                            {pLiveResult.foreign===null?'—':pLiveResult.foreign?'Yes':'No'}
                          </span>
                        </div>
                        <div style={st.statPill}>
                          <span style={st.iKey}>Visa Required</span>
                          <span style={{ fontSize:13, fontWeight:500, color: pLiveResult.visaRequired===null?'#9aa0a6':pLiveResult.visaRequired?'#c5221f':'#1e8e3e' }}>
                            {pLiveResult.visaRequired===null?'—':pLiveResult.visaRequired?'Yes':'No'}
                          </span>
                        </div>
                      </div>
                      {Object.keys(pLiveResult.details).length > 0 && (
                        <div style={{ ...st.infoGrid, borderTop:`1px solid ${rs.border}`, paddingTop:12 }}>
                          {Object.entries(pLiveResult.details).map(([k,v]) => (
                            <div key={k} style={st.infoItem}>
                              <span style={st.iKey}>{k}</span>
                              <span style={st.iVal}>{v}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* History table */}
              {pHistory.length > 0 && (
                <div style={st.card}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                    <div style={{ fontSize:15, fontWeight:500 }}>Check History <span style={{ fontSize:12, color:'#9aa0a6', fontWeight:400, marginLeft:6 }}>{pHistory.length} record{pHistory.length>1?'s':''}</span></div>
                    <button className="gbtn" onClick={() => setPHistory([])} style={{ ...st.gBtn, color:'#ea4335', fontSize:12 }}>
                      <IconTrash size={13}/>Clear history
                    </button>
                  </div>
                  <div style={{ overflowX:'auto' }}>
                    <table style={{ width:'100%', borderCollapse:'collapse', fontSize:13 }}>
                      <thead>
                        <tr style={{ background:'#f8f9fa' }}>
                          {['Profile','Document','ID / Number','Claimed Status','Status','Foreign','Visa',''].map(h => (
                            <th key={h} style={{ ...td, fontWeight:500, color:'#5f6368', fontSize:11, textTransform:'uppercase', letterSpacing:'0.06em', background:'#f8f9fa', borderBottom:'2px solid #e8eaed' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {pHistory.map((e,i) => (
                          <HistoryRow key={i} entry={e} idx={i} onRemove={idx => setPHistory(h => h.filter((_,j) => j!==idx))} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ marginTop:10, fontSize:11, color:'#9aa0a6' }}>
                    Click any row to expand the full detail breakdown.
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* FOOTER */}
      <footer style={st.footer}>
        For development and testing purposes only — not for official use &ensp;·&ensp;
        SA Luhn · ISO 7064 Mod 11-2 · Standard Luhn &ensp;·&ensp;
        C digit: 0 = Citizen · 1 = Permanent Resident
      </footer>
    </div>
  );
}

// ─────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────
const st = {
  root: { minHeight:'100vh', background:'#f8f9fa', fontFamily:"'Roboto',system-ui,sans-serif", color:'#202124', display:'flex', flexDirection:'column', fontSize:14 },
  topbar: { height:60, background:'#fff', borderBottom:'1px solid #e8eaed', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', position:'sticky', top:0, zIndex:200, boxShadow:'0 1px 2px rgba(60,64,67,.08)' },
  brand: { display:'flex', alignItems:'center', gap:12 },
  brandMark: { width:34, height:34, borderRadius:8, background:'#1a73e8', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center' },
  brandName: { fontSize:17, fontWeight:700, letterSpacing:'-0.01em', lineHeight:1.2 },
  brandSub: { fontSize:11, color:'#9aa0a6', lineHeight:1 },
  badge: { fontSize:11, fontWeight:500, color:'#b06000', background:'#fef3e2', border:'1px solid #fce1b2', borderRadius:100, padding:'3px 10px' },
  body: { display:'flex', flex:1, maxWidth:1200, margin:'0 auto', width:'100%', padding:'24px 20px', gap:20, alignItems:'flex-start' },
  sidebar: { width:210, flexShrink:0, background:'#fff', border:'1px solid #e8eaed', borderRadius:12, padding:'10px 0', position:'sticky', top:80, boxShadow:'0 1px 2px rgba(60,64,67,.06)' },
  sideLabel: { fontSize:11, fontWeight:500, color:'#9aa0a6', textTransform:'uppercase', letterSpacing:'0.08em', padding:'0 16px 8px' },
  cChip: { position:'relative', display:'flex', alignItems:'center', gap:10, width:'100%', padding:'9px 16px', background:'transparent', border:'none', cursor:'pointer', transition:'background .12s', color:'#3c4043', fontFamily:"'Roboto',sans-serif", textAlign:'left' },
  activeBar: { position:'absolute', left:0, top:0, bottom:0, width:3, background:'#1a73e8', borderRadius:'0 2px 2px 0', transition:'opacity .12s' },
  main: { flex:1, minWidth:0 },
  strip: { display:'flex', alignItems:'center', gap:14, background:'#fff', border:'1px solid #e8eaed', borderRadius:12, padding:'16px 22px', marginBottom:14, boxShadow:'0 1px 2px rgba(60,64,67,.06)' },
  stripTitle: { fontSize:20, fontWeight:700, letterSpacing:'-0.02em' },
  stripMeta: { fontSize:12, color:'#9aa0a6', marginTop:3 },
  tabBar: { display:'flex', background:'#fff', border:'1px solid #e8eaed', borderRadius:12, marginBottom:14, overflow:'hidden', boxShadow:'0 1px 2px rgba(60,64,67,.06)' },
  tab: { flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:7, padding:'13px', border:'none', background:'transparent', cursor:'pointer', fontSize:14, fontFamily:"'Roboto',sans-serif", transition:'background .12s, color .12s', borderBottom:'2px solid transparent' },
  card: { background:'#fff', border:'1px solid #e8eaed', borderRadius:12, padding:'24px', boxShadow:'0 1px 2px rgba(60,64,67,.06)' },
  infoBanner: { background:'#e8f0fe', border:'1px solid #c5d5f7', borderRadius:10, padding:'14px 18px' },
  optRow: { display:'flex', alignItems:'flex-start', gap:20, flexWrap:'wrap', paddingBottom:20, marginBottom:20, borderBottom:'1px solid #f1f3f4' },
  optGroup: { display:'flex', flexDirection:'column', gap:8 },
  optLabel: { fontSize:11, fontWeight:500, color:'#9aa0a6', textTransform:'uppercase', letterSpacing:'0.08em' },
  chipRow: { display:'flex', gap:6, flexWrap:'wrap' },
  optChip: { padding:'6px 14px', borderRadius:100, border:'1px solid #dadce0', background:'#fff', color:'#3c4043', cursor:'pointer', fontSize:13, fontFamily:"'Roboto',sans-serif", transition:'all .12s' },
  vDiv: { width:1, background:'#f1f3f4', alignSelf:'stretch', margin:'0 4px' },
  pBtn: { display:'flex', alignItems:'center', justifyContent:'center', gap:7, height:42, width:'100%', background:'#1a73e8', color:'#fff', border:'none', borderRadius:8, fontSize:14, fontWeight:500, cursor:'pointer', fontFamily:"'Roboto',sans-serif", transition:'background .12s', letterSpacing:'0.01em' },
  gBtn: { display:'flex', alignItems:'center', gap:5, padding:'7px 13px', border:'1px solid #dadce0', borderRadius:6, background:'#fff', fontSize:13, color:'#3c4043', cursor:'pointer', fontFamily:"'Roboto',sans-serif", transition:'background .12s' },
  resultsLabel: { fontSize:13, color:'#9aa0a6', fontWeight:500 },
  grid: { display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(270px,1fr))', gap:12 },
  idCard: { border:'1px solid #e8eaed', borderRadius:10, padding:'16px', background:'#fafafa', transition:'box-shadow .15s' },
  idTop: { display:'flex', justifyContent:'space-between', alignItems:'center', gap:10 },
  idNum: { fontFamily:"'Roboto Mono',monospace", fontSize:15, fontWeight:500, color:'#1a73e8', letterSpacing:'0.04em', wordBreak:'break-all', flex:1 },
  rule: { height:1, background:'#f1f3f4', margin:'12px 0' },
  infoGrid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px 16px' },
  infoItem: { display:'flex', flexDirection:'column', gap:2 },
  iKey: { fontSize:10, color:'#9aa0a6', fontWeight:500, textTransform:'uppercase', letterSpacing:'0.08em' },
  iVal: { fontSize:13, color:'#3c4043' },
  empty: { display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'44px 20px', border:'1px dashed #e8eaed', borderRadius:10, marginTop:22, textAlign:'center' },
  fieldLabel: { fontSize:13, fontWeight:500, color:'#3c4043', marginBottom:6, display:'block' },
  field: { display:'flex', flexDirection:'column', gap:0 },
  inputRow: { display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' },
  input: { flex:'1 1 200px', height:42, border:'1px solid #dadce0', borderRadius:8, padding:'0 14px', fontSize:14, fontFamily:"'Roboto',sans-serif", color:'#202124', background:'#fff', transition:'border-color .15s,box-shadow .15s', width:'100%' },
  samp: { padding:'6px 12px', border:'1px solid #e8eaed', borderRadius:6, background:'#fff', fontFamily:"'Roboto',sans-serif", fontSize:12, color:'#5f6368', cursor:'pointer', transition:'all .12s' },
  resultBox: { border:'1px solid', borderRadius:10, padding:'16px 20px' },
  statPill: { display:'flex', flexDirection:'column', gap:2, padding:'8px 14px', background:'rgba(255,255,255,.7)', border:'1px solid rgba(255,255,255,.9)', borderRadius:8 },
  footer: { marginTop:'auto', borderTop:'1px solid #e8eaed', background:'#fff', padding:'14px 24px', textAlign:'center', fontSize:11, color:'#9aa0a6' },
};
