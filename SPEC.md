# FileSure bulk CIN and LLPIN format specification

## Scope

Validate the syntax of each input line. A passing result means the identifier matches these format rules. It does not establish that the entity exists or is active in MCA records. No MCA lookup is included. Rules marked provisional require confirmation before implementation.

## CIN

An Indian company CIN has exactly 21 ASCII characters, with no separators. Example `L17110MH1973PLC019786`.

| 1-based positions | Example | Rule | Meaning |
| --- | --- | --- | --- |
| 1 | L | `L` or `U` | Listed or unlisted company, respectively |
| 2–6 | 17110 | Five digits `0–9` | National Industrial Classification (NIC) activity code |
| 7–8 | MH | Two uppercase letters `A–Z`; check the provisional state/UT set below | State/UT code associated with registration |
| 9–12 | 1973 | Four digits; year must be between 1850 and the current calendar year inclusive | Incorporation year |
| 13–15 | PLC | Three uppercase letters `A–Z`; see company type policy below | Company type/class code |
| 16–21 | 019786 | Six digits `0–9` | ROC registration number |

Keep numeric segments as text to preserve leading zeros. The year bounds are a FileSure plausibility policy. Use the current year at validation time and make the lower bound configurable pending confirmation. Do not infer an exact incorporation date from a year. Do not require a particular NIC code or registration number to be nonzero without a confirmed MCA rule.

### Provisional CIN code sets

Use these state/UT codes as the initial accepted set, including historical forms. An unrecognized two-letter code is a state-code error under this provisional policy.

| Codes | States/UTs |
| --- | --- |
| AN, AP, AR, AS, BR, CG, CH | Andaman and Nicobar Islands, Andhra Pradesh, Arunachal Pradesh, Assam, Bihar, Chhattisgarh, Chandigarh |
| DL, GA, GJ, HP, HR, JH, JK | Delhi, Goa, Gujarat, Himachal Pradesh, Haryana, Jharkhand, Jammu and Kashmir |
| KA, KL, LD, MH, ML, MN, MP, MZ | Karnataka, Kerala, Lakshadweep, Maharashtra, Meghalaya, Manipur, Madhya Pradesh, Mizoram |
| NL, PB, PY, RJ, SK, TN, TR, UP, WB | Nagaland, Punjab, Puducherry, Rajasthan, Sikkim, Tamil Nadu, Tripura, Uttar Pradesh, West Bengal |
| DD, DN, OR, OD, TS, TG, UK, UT, LA | Legacy or alternative codes and newer jurisdictions requiring MCA confirmation |

For the initial spec, check company type for three letters and recognize `PLC` (public limited), `PTC` (private limited), `GOI` (Union government), `SGC` (state government), `FLC` and `FTC` (foreign-related classifications), `OPC` (one person), and `NPL` (not for profit). Treat other three-letter values as unrecognized warnings pending an authoritative exhaustive list. Do not reject solely for an unrecognized type. Confirm precise meanings of FLC/FTC and all other codes before enforcing a whitelist.

## LLPIN

An LLP identification number in the supported format has exactly eight ASCII characters including the hyphen. Example `AAA-1234`.

| 1-based positions | Example | Rule | Meaning |
| --- | --- | --- | --- |
| 1–3 | AAA | Three uppercase letters `A–Z` | ROC-issued series prefix |
| 4 | - | ASCII hyphen `-` (U+002D) | Separator |
| 5–8 | 1234 | Four digits `0–9` | Number within the series |

The example has eight characters, counting the hyphen. Preserve leading zeros. The prefix is not assumed to encode geography or company class. Listed/unlisted status, NIC activity code, state/UT, incorporation year, company type and CIN registration number are not applicable to LLPIN. Its own numeric suffix is the LLP identifier number.

## Bulk input and normalization

- Split on LF, CRLF and standalone CR, treating CRLF as one line break. Retain original 1-based line numbers, including gaps from skipped blank lines.
- Skip blank or whitespace-only lines and show the skipped count. An entirely blank input yields no results and a prompt to enter identifiers.
- Trim leading and trailing whitespace and uppercase ASCII `a–z` for validation. Preserve the original input for display and error positions. Show normalization when it changed the value. Do not silently remove internal whitespace or transliterate Unicode.
- Treat one nonblank line as one identifier. Commas and tabs within a line are invalid characters. Report their positions and suggest putting each identifier on its own line. A tab at the edge is trimmed as whitespace. Do not silently split CSV or TSV input.
- Detect the intended format from the input shape when possible. A three-letter prefix followed by a hyphen or four digits indicates LLPIN. A leading L/U followed by digits indicates CIN. For ambiguous input, report that the format could not be determined and show both templates. Do not invent a type or silently repair the input.
- A missing LLPIN hyphen is invalid. If the input has three letters and four digits, report the missing hyphen at position 4 and validate the digits as the suffix. Suggest the hyphenated value. Other punctuation, including Unicode dashes, is invalid.
- Reject non-ASCII letters, digits, emoji and symbols within an identifier. Report each offending character using its original position. Do not use Unicode-wide digit or letter classes for validation.
- Never automatically replace letter O with digit 0 or letter I with digit 1. Report the actual character and the required character class. Suggest checking the source when these look-alikes occur.
- Report length errors for extra or missing characters. Validate all independently identifiable positions. For a missing suffix, identify the insertion point and number of missing characters. For extra trailing characters, identify their positions. Avoid claiming a precise correction when alignment is ambiguous.
- Detect duplicates using the trimmed, ASCII-uppercased value. Retain every line and its validation result, mark later occurrences as duplicates with the first line number, and count duplicates separately. Duplicate status does not itself make a well-formed identifier invalid.
- Process 1,000 or more lines without truncation. Keep results in input order and report totals for valid, invalid, skipped and duplicate lines. Duplicate count overlaps valid/invalid counts. Use linear processing and bounded per-line diagnostics. Any future input limit must be explicit and must never silently discard lines.

## Error messages

For each invalid line, report all independently detectable errors in position order. Each error includes the original 1-based character position or range, the expected value or rule, the actual value found, and a plain-English fix. Count positions in Unicode code points in the original line, excluding the line ending. Map normalized positions back to the original after trimming. For missing characters, use the 1-based insertion position, which may be one past the end. For a missing field, report the expected range and mark the value as missing.

For example, line `AAA1234` has an LLPIN error at position 4, expected `-`, found `1` at the insertion point. Fix by inserting a hyphen after the three letters. Distinguish the insertion point from the character currently there. For an unknown state code, report positions 7–8, the allowed code set, the code found, and advise checking the registered state. For a future year, report positions 9–12, the permitted range, the year found, and advise checking the incorporation year.

Report length and character errors together where independently meaningful. Use field-level errors for invalid state or year values and character-level errors for wrong character classes. Skip semantic checks on fields with missing or nonnumeric characters. Avoid repeated errors for the same defect. If the format is ambiguous, report the ambiguity and offending characters without speculative field errors.

## Rules I am unsure about

- Confirm the complete MCA state/UT code set, especially `DD`/`DN` after their merger, `OR`/`OD` for Odisha, `TS`/`TG` for Telangana, `UK`/`UT` for Uttarakhand, and `LA` after the Jammu and Kashmir split. Confirm which historical codes MCA retains and whether `UK`, `OD`, `TG` and `LA` occur in issued CINs. The provisional list is not an authoritative MCA registry.
- Confirm all company type codes, including `PLC`, `PTC`, `GOI`, `SGC`, `FLC`, `FTC`, `OPC`, `NPL`, and possible `GAP`, `GAT`, `ULL`, `ULT`. Confirm their meanings and whether unknown codes should fail validation.
- Confirm LLPIN prefix alphabet restrictions, whether letters such as I or O are excluded, whether numeric suffixes may be `0000`, and whether any historical or newer formats differ from `AAA-0000`. Until verified, allow all ASCII letters and four digits in the supported format.
- Confirm the earliest possible incorporation year and whether zero-only NIC or registration numbers require rejection. The 1850 lower bound is a provisional plausibility rule.

## References

- [MCA data dictionary](https://www.mcacdm.nic.in/docs/metadata.pdf) describes CIN segment positions and meanings.
- [MCA company/LLP search](https://mca.gov.in/content/mca/global/en/mca/fo-llp-services/findCinFinalSingleCom.html) provides an official reference point for checking issued identifiers.
- [Government of Delhi ASI manual](https://des.delhi.gov.in/sites/default/files/DES/generic_multiple_files/asi_manual_2022-23.pdf) describes CIN segments and several ownership codes.
- [CS Pratik K Shah format guide](https://learn.cspratik.com/docs/other-resources/state-codes-cin-format/) supplies a secondary reference for the provisional code lists and LLPIN shape. Confirm these against MCA before enforcing additional restrictions.
