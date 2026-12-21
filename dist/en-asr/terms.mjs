// Apply only to the English speech transcript. Keep corrections narrow
// and leave ordinary words, typed input and place numbers untouched.
export function guideTerms(raw){
  return raw.trim()
    .replace(/\b(?:[kc]o[ -]?fu)\s+castle\b/gi,'Kofu Castle')
    .replace(/\bkey\s+platform\b/gi,'Keep Platform')
    .replace(/\b[ck]o[ -]?e[td]o[ -]?[kc]ofu\s+han[au][ -]?k{1,2}o(?:j|g)i\b/gi,'Koedo Kofu Hanakoji')
    .replace(/\bkofu\s+kam[ae]yazah?\b/gi,'Kofu Kameyaza')
    .replace(/\buchi[ -]?matsukag[ae]\s+gate\b/gi,'Uchimatsukage Gate')
    .replace(/\byamano[ -]?te[ -]?a?gate\b/gi,'Yamanote Gate')
    .replace(/\bpenn[ -](?=(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|[1-9]|1[0-8])\b)/gi,'pin ')
    .replace(/^(tell me about|show me|go to|what is) (pintu|pintan|pintwell)(?=[?.!]*$)/i,
      (_,lead,word)=>lead+' pin '+({pintu:2,pintan:10,pintwell:12})[word.toLowerCase()])
}
