// Based on SPEC.md and published CIN/ROC references. Regional and legacy entries
// are provisional. No live MCA database or full NIC 2008 table is included.
export const stateCodes: Readonly<Record<string, string>> = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CG: 'Chhattisgarh', CH: 'Chandigarh', DL: 'Delhi',
  GA: 'Goa', GJ: 'Gujarat', HP: 'Himachal Pradesh', HR: 'Haryana', JH: 'Jharkhand',
  JK: 'Jammu and Kashmir', KA: 'Karnataka', KL: 'Kerala', LD: 'Lakshadweep',
  MH: 'Maharashtra', ML: 'Meghalaya', MN: 'Manipur', MP: 'Madhya Pradesh',
  MZ: 'Mizoram', NL: 'Nagaland', PB: 'Punjab', PY: 'Puducherry', RJ: 'Rajasthan',
  SK: 'Sikkim', TN: 'Tamil Nadu', TR: 'Tripura', UP: 'Uttar Pradesh', WB: 'West Bengal',
  DD: 'Daman and Diu (legacy)', DN: 'Dadra and Nagar Haveli (legacy)',
  OR: 'Odisha (legacy)', OD: 'Odisha (provisional)', TS: 'Telangana (provisional)',
  TG: 'Telangana (provisional)', UK: 'Uttarakhand (provisional)',
  UT: 'Uttarakhand (provisional)', LA: 'Ladakh (provisional)',
  PN: 'Pune, Maharashtra (ROC code, provisional)',
  MR: 'Navi Mumbai, Maharashtra (ROC code, provisional)',
  ME: 'Nagpur, Maharashtra (ROC code, provisional)',
  TZ: 'Coimbatore, Tamil Nadu (ROC code, provisional)',
}

// Preserve the original code in the CIN. These notes do not rewrite identifiers.
// Regional ROC codes are not interchangeable with state codes.
export const stateCodeNotes: Readonly<Record<string, string>> = {
  MH: 'Maharashtra. Pune, Navi Mumbai and Nagpur may have separate ROC codes PN, MR and ME.',
  PN: 'Pune ROC, Maharashtra. Confirm the code against the incorporation certificate.',
  MR: 'Navi Mumbai ROC, Maharashtra. Confirm the code against the incorporation certificate.',
  ME: 'Nagpur ROC, Maharashtra. Confirm the code against the incorporation certificate.',
  TN: 'Tamil Nadu. TZ may identify the Coimbatore ROC.',
  TZ: 'Coimbatore ROC, Tamil Nadu. Confirm the code against the incorporation certificate.',
  TG: 'Telangana. TS is an alternative code to check against the issued CIN.',
  TS: 'Telangana. TG is an alternative code to check against the issued CIN.',
  OR: 'Orissa, now Odisha. OD is a provisional alternative.',
  OD: 'Odisha, formerly Orissa. OR may appear on older records.',
  DL: 'Delhi. Older Haryana records may show DL before HR, but this requires MCA confirmation. DL alone does not establish Haryana.',
  HR: 'Haryana. Check older records showing DL against the incorporation certificate.',
  DD: 'Daman and Diu, now part of the merged union territory with Dadra and Nagar Haveli.',
  DN: 'Dadra and Nagar Haveli, now part of the merged union territory with Daman and Diu.',
  JK: 'Jammu and Kashmir. Ladakh became a separate union territory in 2019.',
  LA: 'Ladakh. Confirm use in issued CINs with MCA.',
  UK: 'Uttarakhand. UT is a provisional alternative.',
  UT: 'Uttarakhand. UK is a provisional alternative.',
}
