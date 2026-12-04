(function(){
"use strict";
const stickers=[
{id:"gago-ka",label:"GAGO KA 😭",emoji:"😭",category:"Kalokohan",accent:"#8e62d2"},
{id:"edi-wow",label:"EDI WOW",emoji:"😎",category:"Patama",accent:"#8e62d2"},
{id:"sana-all",label:"SANA ALL",emoji:"🥹",category:"Lambing",accent:"#e56bb2"},
{id:"miss-na-kita",label:"MISS NA KITA",emoji:"💗",category:"Lambing",accent:"#df65aa"},
{id:"pagod-na-ako",label:"PAGOD NA AKO",emoji:"😩",category:"Drama",accent:"#8056c7"},
{id:"weh",label:"WEH?",emoji:"🤨",category:"Patama",accent:"#7955c9"},
{id:"hahahaha",label:"HAHAHAHA!",emoji:"🤣",category:"Kalokohan",accent:"#8b5bd2"},
{id:"ayoko-na",label:"AYOKO NA",emoji:"😤",category:"Drama",accent:"#a24fc1"},
{id:"kain-tayo",label:"KAIN TAYO",emoji:"🐶",category:"Araw-araw",accent:"#e3a24b"},
{id:"dasurv",label:"DASURV!",emoji:"⭐",category:"Bongga",accent:"#9b6ce0"},
{id:"halika-dito",label:"HALIKA DITO",emoji:"🫶",category:"Lambing",accent:"#9c62d0"},
{id:"omg-beh",label:"OMG BEH!",emoji:"😳",category:"Kalokohan",accent:"#a65bcf"}
,
{id:"antok-na",label:"ANTOK NA AKO",emoji:"🥱",category:"Drama",accent:"#8b78c9"},
{id:"charot-lang",label:"CHAROT LANG!",emoji:"🤭",category:"Kalokohan",accent:"#e77bb0"},
{id:"yakap-please",label:"YAKAP PLEASE",emoji:"🫂",category:"Lambing",accent:"#df83ad"},
{id:"kalma-beh",label:"KALMA BEH",emoji:"🧘",category:"Araw-araw",accent:"#65b8b0"},
{id:"gutom-na",label:"GUTOM NA 'KO",emoji:"🍜",category:"Araw-araw",accent:"#e5a04f"},
{id:"slay-beh",label:"SLAY BEH!",emoji:"💅",category:"Bongga",accent:"#c66be0"},
{id:"iyak-malala",label:"IYAK MALALA",emoji:"😭",category:"Drama",accent:"#658bd8"},
{id:"seen-zone",label:"SEEN ZONE KA",emoji:"👀",category:"Patama",accent:"#8c72c9"},
{id:"thank-you-beh",label:"THANK YOU BEH!",emoji:"🥰",category:"Lambing",accent:"#df78aa"},
{id:"laban-lang",label:"LABAN LANG!",emoji:"💪",category:"Bongga",accent:"#e0a04e"},
{id:"teka-muna",label:"TEKA MUNA",emoji:"✋",category:"Kalokohan",accent:"#69a9d3"},
{id:"goodnight-beh",label:"NIGHTY BEH!",emoji:"🌙",category:"Araw-araw",accent:"#7768bd"}
,
{id:"kainis-beh",label:"KAINIS BEH!",emoji:"😤",category:"Kalokohan",accent:"#d77c91"},
{id:"luh-beh",label:"LUH?!",emoji:"😳",category:"Patama",accent:"#8d78cb"},
{id:"good-vibes",label:"GOOD VIBES LANG",emoji:"🌈",category:"Araw-araw",accent:"#67b9b1"},
{id:"labyu-beh",label:"LABYU BEH",emoji:"💗",category:"Lambing",accent:"#df79ae"},
{id:"sige-na",label:"SIGE NA NGA",emoji:"🙄",category:"Patama",accent:"#8b75c7"},
{id:"kaya-mo-yan",label:"KAYA MO 'YAN",emoji:"💪",category:"Bongga",accent:"#e5a34e"},
{id:"teka-lang",label:"TEKA LANG HA",emoji:"🤔",category:"Kalokohan",accent:"#69a8d1"},
{id:"sana-ol",label:"SANA OL!",emoji:"🥹",category:"Lambing",accent:"#e7a0c0"},
{id:"solid-beh",label:"SOLID KA!",emoji:"🤝",category:"Lambing",accent:"#72bba9"},
{id:"shet-beh",label:"SHET BEH!",emoji:"✨",category:"Bongga",accent:"#c277dc"},
{id:"sorry-beh",label:"SORRY NA BEH",emoji:"🥺",category:"Drama",accent:"#829bd6"},
{id:"bye-muna",label:"BYE MUNA!",emoji:"👋",category:"Araw-araw",accent:"#79b6d5"}
];
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function svgFor(s){
const art={
"gago-ka":'<path d="M139 161Q105 99 146 64Q185 24 239 57Q291 42 306 105L291 186Z" fill="#49305f" stroke="#302044" stroke-width="10"/><path d="M145 135Q145 74 207 72Q273 70 282 136L270 206Q251 244 208 244Q163 240 148 199Z" fill="#ffd2b7" stroke="#75465b" stroke-width="7"/><path d="M157 151Q177 130 193 151M225 151Q244 130 261 151" fill="none" stroke="#38243d" stroke-width="9" stroke-linecap="round"/><ellipse cx="178" cy="172" rx="8" ry="13" fill="#fff"/><ellipse cx="244" cy="172" rx="8" ry="13" fill="#fff"/><path d="M189 198Q207 178 226 198Q219 224 206 225Q194 220 189 198Z" fill="#71344d"/><path d="M146 177Q117 162 111 190Q107 220 142 220M279 177Q311 160 315 190Q318 218 284 220" fill="none" stroke="#ffd2b7" stroke-width="17" stroke-linecap="round"/><path d="M157 122Q133 100 147 87M270 121Q291 99 280 84" fill="none" stroke="#68c9ed" stroke-width="9" stroke-linecap="round"/><path d="M130 112l-17-18m190 16 18-18" stroke="#ff8dba" stroke-width="8" stroke-linecap="round"/>',
"hahahaha":'<path d="M143 160Q103 96 151 56Q203 13 265 62Q313 105 281 184L263 210H151Z" fill="#59365f" stroke="#302044" stroke-width="10"/><path d="M149 128Q151 77 209 75Q267 75 278 132L264 206Q244 244 207 242Q164 240 151 201Z" fill="#ffcfad" stroke="#75465b" stroke-width="7"/><path d="M165 151Q180 135 195 153M225 153Q242 135 258 151" fill="none" stroke="#39233f" stroke-width="9" stroke-linecap="round"/><path d="M181 180Q209 160 239 181Q236 223 211 225Q185 218 181 180Z" fill="#8d3f61"/><path d="M196 190Q211 181 226 190" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M149 180Q116 160 112 194M271 181Q304 161 309 194" stroke="#ffcfad" stroke-width="18" stroke-linecap="round"/><path d="M137 157l-18-19m161 15 21-18" stroke="#67c9ef" stroke-width="10" stroke-linecap="round"/><path d="M115 91l-18-17m213 13 20-19" stroke="#ffcf4d" stroke-width="8" stroke-linecap="round"/>',
"sana-all":'<path d="M158 152Q115 101 151 66Q177 43 202 83Q226 41 263 67Q302 99 263 157L210 202Z" fill="#f3b4cf" stroke="#6c426f" stroke-width="10"/><path d="M170 139Q184 124 198 140M224 140Q240 124 253 139" fill="none" stroke="#60405f" stroke-width="8" stroke-linecap="round"/><path d="M190 164Q210 181 231 164" fill="none" stroke="#b24c78" stroke-width="7" stroke-linecap="round"/><path d="M139 188Q115 177 105 202M280 188Q304 177 314 202" fill="none" stroke="#f3b4cf" stroke-width="17" stroke-linecap="round"/><path d="M210 83c-17-20-42 4 0 35 42-31 17-55 0-35Z" fill="#ff668f" stroke="#fff" stroke-width="5"/><path d="M164 108q-15 19 1 27m90-27q15 19-1 27" fill="none" stroke="#78c9ee" stroke-width="8" stroke-linecap="round"/>',
"miss-na-kita":'<g stroke="#49305f" stroke-width="9" stroke-linejoin="round"><path d="M122 145Q99 88 139 76Q166 65 178 110L182 191Q162 228 126 207Z" fill="#f5b1c8"/><path d="M243 145Q225 88 263 76Q291 65 302 110L304 191Q286 228 250 207Z" fill="#b9a1ef"/><path d="M155 155Q209 114 267 155L273 210Q213 261 149 210Z" fill="#ffb3cf"/></g><circle cx="148" cy="157" r="7" fill="#49305f"/><circle cx="169" cy="157" r="7" fill="#49305f"/><circle cx="265" cy="157" r="7" fill="#49305f"/><circle cx="286" cy="157" r="7" fill="#49305f"/><path d="M155 189Q209 228 264 189" fill="none" stroke="#c94e85" stroke-width="8" stroke-linecap="round"/><path d="M187 127Q209 105 231 127" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M207 94c-18-21-47 5 0 40 47-35 18-61 0-40Z" fill="#ff668f" stroke="#fff" stroke-width="5"/>',
"halika-dito":'<path d="M160 155Q123 115 151 75Q178 39 213 70Q247 36 278 77Q307 119 259 162L210 207Z" fill="#ff8ab4" stroke="#6e3c73" stroke-width="10"/><path d="M171 128Q183 110 195 128M226 128Q239 110 251 128" stroke="#6e3c73" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M190 153Q210 169 232 153" stroke="#a43f69" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M151 190Q119 182 112 207M267 190Q299 182 306 207" stroke="#ffb2c9" stroke-width="17" stroke-linecap="round"/><path d="M113 207l-15-13m15 13 2-19m191 19 15-13m-15 13-2-19" stroke="#6e3c73" stroke-width="7" stroke-linecap="round"/><path d="M117 80l-12-20m194 20 12-20" stroke="#ffd86e" stroke-width="8" stroke-linecap="round"/>',
"pagod-na-ako":'<path d="M119 169Q87 118 120 91L142 55 173 89Q207 68 241 88L276 56 300 101Q331 153 294 204L270 231H138Z" fill="#e9b47a" stroke="#64452f" stroke-width="10"/><path d="M151 143Q174 131 192 147M226 147Q246 131 267 143" stroke="#553a36" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M194 177Q209 166 224 177" stroke="#553a36" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M143 199Q209 224 277 199" fill="none" stroke="#fff0d7" stroke-width="13"/><path d="M108 216Q210 185 311 216L299 245Q210 268 121 245Z" fill="#9a82d2" stroke="#51406f" stroke-width="9"/><path d="M169 112l-13-9m104 9 13-9" stroke="#8b6041" stroke-width="7" stroke-linecap="round"/><path d="M300 74q28-22 32 5q-20-7-24 18" fill="none" stroke="#9a82d2" stroke-width="7"/>',
"ayoko-na":'<path d="M147 147Q116 90 157 57Q207 18 259 61Q302 96 275 160L258 205H151Z" fill="#51335d" stroke="#302044" stroke-width="10"/><path d="M151 126Q156 76 210 77Q266 77 275 129L263 198Q245 235 209 235Q166 232 153 195Z" fill="#f6c3a9" stroke="#70485a" stroke-width="7"/><path d="M166 151l24-9m34 0 25 9" stroke="#38243d" stroke-width="9" stroke-linecap="round"/><path d="M188 188Q209 171 232 188" stroke="#9c4562" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M147 176l-28-17m159 17 28-17" stroke="#f6c3a9" stroke-width="17" stroke-linecap="round"/><path d="M118 159l-15-20m205 20 15-20" stroke="#ff8a67" stroke-width="8" stroke-linecap="round"/><path d="M145 93l-17-12m155 12 17-12" stroke="#ffd86e" stroke-width="8" stroke-linecap="round"/>',
"edi-wow":'<path d="M145 153Q110 92 154 54Q207 14 261 59Q302 100 274 171L259 205H150Z" fill="#44305b" stroke="#2d203f" stroke-width="10"/><path d="M151 126Q155 77 211 76Q266 78 276 129L262 198Q245 235 210 235Q167 232 153 196Z" fill="#f8c6a7" stroke="#70485a" stroke-width="7"/><path d="M164 147Q184 129 201 145M228 147Q248 127 265 141" fill="none" stroke="#39243f" stroke-width="9" stroke-linecap="round"/><path d="M185 184Q211 194 235 181" stroke="#9a4c69" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M152 113Q177 93 203 108" stroke="#44305b" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M145 190l-28 17m160-17 28 17" stroke="#f8c6a7" stroke-width="18" stroke-linecap="round"/><path d="M112 85l-12-18m211 18 12-18" stroke="#ffd86e" stroke-width="8" stroke-linecap="round"/>',
"weh":'<path d="M130 166Q103 102 146 70L164 38 190 74Q220 56 250 74L279 39 298 80Q328 135 292 194L270 218H143Z" fill="#d7a56e" stroke="#63472f" stroke-width="10"/><path d="M151 136Q160 88 211 88Q263 88 277 138L265 198Q244 232 209 232Q169 230 153 197Z" fill="#f5d0a6" stroke="#74533d" stroke-width="7"/><path d="M167 147Q183 131 198 145M226 142Q245 126 261 140" fill="none" stroke="#49352f" stroke-width="9" stroke-linecap="round"/><circle cx="185" cy="160" r="7" fill="#49352f"/><circle cx="244" cy="155" r="7" fill="#49352f"/><path d="M192 190Q210 179 226 190" fill="none" stroke="#9b5a62" stroke-width="7" stroke-linecap="round"/><path d="M291 108l29-23 9 34-38 15" fill="#fff" stroke="#63472f" stroke-width="7"/><path d="M303 112l18-10" stroke="#63472f" stroke-width="6"/>',
"kain-tayo":'<path d="M112 150Q210 119 308 150L291 215Q210 265 129 215Z" fill="#fff4df" stroke="#8c5b40" stroke-width="10"/><path d="M119 151Q210 182 301 151" fill="none" stroke="#e9a0a4" stroke-width="9"/><path d="M150 135Q132 98 160 91Q182 84 187 121Q205 81 224 101Q240 117 221 142Q252 92 273 115Q287 132 261 153Z" fill="#fff" stroke="#c48a56" stroke-width="8"/><circle cx="178" cy="177" r="7" fill="#654536"/><circle cx="241" cy="177" r="7" fill="#654536"/><path d="M193 194Q210 208 226 194" stroke="#c86c63" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M129 199Q95 182 93 210M291 199Q326 182 328 210" stroke="#fff4df" stroke-width="16" stroke-linecap="round"/><path d="M286 79l42-34" stroke="#8c5b40" stroke-width="9" stroke-linecap="round"/><path d="M310 42l21-10-6 24" fill="#ffd36f" stroke="#8c5b40" stroke-width="5"/>',
"dasurv":'<path d="M210 51L233 112 298 116 248 158 264 222 210 186 156 222 172 158 122 116 187 112Z" fill="#ffd15c" stroke="#8b5a35" stroke-width="10" stroke-linejoin="round"/><circle cx="190" cy="143" r="7" fill="#69452f"/><circle cx="230" cy="143" r="7" fill="#69452f"/><path d="M190 164Q210 185 231 164" fill="none" stroke="#9c4c59" stroke-width="7" stroke-linecap="round"/><path d="M135 194l-28 18m178-18 28 18" stroke="#ffd15c" stroke-width="16" stroke-linecap="round"/><path d="M105 88l-17-20m227 20 17-20M111 242l-17 13m212-13 17 13" stroke="#ff8db8" stroke-width="9" stroke-linecap="round"/>',
"omg-beh":'<path d="M143 157Q107 94 153 57Q204 17 261 61Q302 101 277 173L259 206H151Z" fill="#5a3a72" stroke="#302044" stroke-width="10"/><path d="M151 127Q155 77 211 76Q266 77 276 129L263 199Q244 237 209 236Q167 233 153 198Z" fill="#f7c4a7" stroke="#70485a" stroke-width="7"/><circle cx="181" cy="155" r="13" fill="#fff" stroke="#44304d" stroke-width="6"/><circle cx="241" cy="155" r="13" fill="#fff" stroke="#44304d" stroke-width="6"/><circle cx="183" cy="156" r="5" fill="#44304d"/><circle cx="239" cy="156" r="5" fill="#44304d"/><ellipse cx="211" cy="190" rx="14" ry="18" fill="#8d4963"/><path d="M147 183l-23 17m160-17 23 17" stroke="#f7c4a7" stroke-width="17" stroke-linecap="round"/><path d="M113 81l-12-18m208 18 12-18" stroke="#ffd86e" stroke-width="8" stroke-linecap="round"/>',
"antok-na":"<path d=\"M130 165Q104 105 150 65L180 82 207 54 239 82 272 60Q320 112 290 190L270 220H145Z\" fill=\"#8d704f\" stroke=\"#493b35\" stroke-width=\"10\"/><path d=\"M151 135Q160 92 210 92Q260 92 273 137L260 203Q239 235 210 235Q170 232 154 199Z\" fill=\"#f4d2a9\" stroke=\"#72533f\" stroke-width=\"7\"/><path d=\"M168 157q18 14 34 0m18 0q18 14 34 0\" fill=\"none\" stroke=\"#493b35\" stroke-width=\"9\" stroke-linecap=\"round\"/><path d=\"M190 190q20 15 40 0\" fill=\"none\" stroke=\"#a65b70\" stroke-width=\"7\"/><path d=\"M291 75q34-18 27 13q-20-5-27 18m-183-31q-30-18-25 13q18-5 25 18\" fill=\"none\" stroke=\"#fff\" stroke-width=\"8\"/><text x=\"315\" y=\"68\" font-size=\"30\" fill=\"#fff\">Z</text>",
"charot-lang":"<path d=\"M145 160Q110 96 153 57Q204 17 261 61Q302 101 277 173L259 206H151Z\" fill=\"#59365f\" stroke=\"#302044\" stroke-width=\"10\"/><path d=\"M151 127Q155 77 211 76Q266 77 276 129L263 199Q244 237 209 236Q167 233 153 198Z\" fill=\"#f7c4a7\" stroke=\"#70485a\" stroke-width=\"7\"/><path d=\"M168 150q17-16 32 0m34 0q17-16 32 0\" fill=\"none\" stroke=\"#44304d\" stroke-width=\"9\" stroke-linecap=\"round\"/><path d=\"M188 184q22 19 44 0\" fill=\"none\" stroke=\"#9c4968\" stroke-width=\"8\"/><path d=\"M148 190l-30 15m154-15 30 15\" stroke=\"#f7c4a7\" stroke-width=\"17\" stroke-linecap=\"round\"/><path d=\"M105 73l14-20 14 20-14 20zm190 0 14-20 14 20-14 20z\" fill=\"#ffe28a\"/>",
"yakap-please":"<path d=\"M210 64C175 17 112 49 130 112Q145 158 210 207Q275 158 290 112C308 49 245 17 210 64Z\" fill=\"#ff8bb7\" stroke=\"#713f70\" stroke-width=\"10\"/><path d=\"M155 135Q180 111 202 138M218 138Q241 111 265 135\" fill=\"none\" stroke=\"#713f70\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M183 162Q210 184 237 162\" fill=\"none\" stroke=\"#a84970\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M123 188Q96 174 94 207M297 188Q324 174 326 207\" stroke=\"#ffb4cd\" stroke-width=\"18\" stroke-linecap=\"round\"/><path d=\"M100 102l-18-16m238 16 18-16\" stroke=\"#fff\" stroke-width=\"8\" stroke-linecap=\"round\"/>",
"kalma-beh":"<path d=\"M210 48Q250 78 267 121Q283 169 251 209Q210 248 169 209Q137 169 153 121Q170 78 210 48Z\" fill=\"#8bd4c7\" stroke=\"#3e827c\" stroke-width=\"10\"/><path d=\"M177 143q14-12 28 0m10 0q14-12 28 0\" fill=\"none\" stroke=\"#315d5b\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M187 173q23 18 46 0\" fill=\"none\" stroke=\"#315d5b\" stroke-width=\"7\" stroke-linecap=\"round\"/><path d=\"M120 117q-24-21-33 7m213-7q24-21 33 7M119 205q-23 15-31-8m213 8q23 15 31-8\" fill=\"none\" stroke=\"#fff\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M210 25v-18m-62 34-12-14m136 14 12-14\" stroke=\"#fff\" stroke-width=\"7\" stroke-linecap=\"round\"/>",
"gutom-na":"<path d=\"M120 145Q210 104 300 145L285 215Q210 263 135 215Z\" fill=\"#fff1d7\" stroke=\"#98623c\" stroke-width=\"10\"/><path d=\"M133 148Q210 179 287 148\" fill=\"none\" stroke=\"#e8a45d\" stroke-width=\"10\"/><path d=\"M155 135q-17-30 9-42 24-7 30 27 17-39 40-19 16 17-7 42 31-31 49-7 11 17-17 39H160Z\" fill=\"#f4d27e\" stroke=\"#98623c\" stroke-width=\"7\"/><circle cx=\"185\" cy=\"180\" r=\"7\" fill=\"#654536\"/><circle cx=\"236\" cy=\"180\" r=\"7\" fill=\"#654536\"/><path d=\"M193 198q17 14 34 0\" fill=\"none\" stroke=\"#b95c52\" stroke-width=\"7\" stroke-linecap=\"round\"/><path d=\"M111 91q-20-25 8-36m190 36q20-25-8-36\" fill=\"none\" stroke=\"#fff\" stroke-width=\"8\"/>",
"slay-beh":"<path d=\"M140 165Q111 102 153 62Q210 16 267 62Q309 104 280 176L260 211H151Z\" fill=\"#5b365f\" stroke=\"#302044\" stroke-width=\"10\"/><path d=\"M151 130Q157 78 211 78Q265 78 275 130L262 198Q244 235 210 235Q169 232 153 198Z\" fill=\"#f7c4a7\" stroke=\"#70485a\" stroke-width=\"7\"/><path d=\"M164 145q20-17 39 0m18 0q20-17 39 0\" fill=\"none\" stroke=\"#44304d\" stroke-width=\"9\" stroke-linecap=\"round\"/><path d=\"M187 181q23 18 46 0\" fill=\"none\" stroke=\"#9c4968\" stroke-width=\"8\"/><path d=\"M140 191l-27 19m167-19 27 19\" stroke=\"#f7c4a7\" stroke-width=\"18\" stroke-linecap=\"round\"/><path d=\"M98 100l-18-28 34 7 18-28 7 35zM286 86l20-28 8 33 31 8-31 17z\" fill=\"#ffd35f\" stroke=\"#fff\" stroke-width=\"5\"/>",
"iyak-malala":"<path d=\"M142 160Q109 96 153 57Q205 17 262 62Q304 105 277 174L258 208H151Z\" fill=\"#5c477f\" stroke=\"#302044\" stroke-width=\"10\"/><path d=\"M151 127Q155 77 211 76Q266 77 276 129L263 199Q244 237 209 236Q167 233 153 198Z\" fill=\"#f7c4a7\" stroke=\"#70485a\" stroke-width=\"7\"/><path d=\"M164 145q19-15 37 0m23 0q19-15 37 0\" fill=\"none\" stroke=\"#44304d\" stroke-width=\"9\"/><path d=\"M190 183q20-17 40 0\" fill=\"none\" stroke=\"#9c4968\" stroke-width=\"8\"/><path d=\"M174 159q-18 32 0 50 16-15 0-50m74 0q-18 32 0 50 16-15 0-50\" fill=\"#70c9ef\" stroke=\"#fff\" stroke-width=\"4\"/><path d=\"M120 90l-18-16m196 16 18-16\" stroke=\"#8dd8ff\" stroke-width=\"9\" stroke-linecap=\"round\"/>",
"seen-zone":"<path d=\"M210 73Q130 73 82 145Q130 217 210 217Q290 217 338 145Q290 73 210 73Z\" fill=\"#f5d8a9\" stroke=\"#72533f\" stroke-width=\"10\"/><ellipse cx=\"210\" cy=\"145\" rx=\"67\" ry=\"48\" fill=\"#fff\" stroke=\"#72533f\" stroke-width=\"8\"/><circle cx=\"210\" cy=\"145\" r=\"28\" fill=\"#72a9d9\" stroke=\"#31577a\" stroke-width=\"7\"/><circle cx=\"210\" cy=\"145\" r=\"12\" fill=\"#302044\"/><circle cx=\"220\" cy=\"133\" r=\"8\" fill=\"#fff\"/><path d=\"M104 85l-16-18m228 18 16-18\" stroke=\"#fff\" stroke-width=\"8\" stroke-linecap=\"round\"/>",
"thank-you-beh":"<path d=\"M210 62C175 17 112 49 130 112Q145 158 210 207Q275 158 290 112C308 49 245 17 210 62Z\" fill=\"#f7b0cb\" stroke=\"#713f70\" stroke-width=\"10\"/><circle cx=\"178\" cy=\"132\" r=\"8\" fill=\"#713f70\"/><circle cx=\"242\" cy=\"132\" r=\"8\" fill=\"#713f70\"/><path d=\"M185 158q25 27 50 0\" fill=\"none\" stroke=\"#a84970\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M120 191q-23-15-29 9m209-9q23-15 29 9\" fill=\"none\" stroke=\"#f7b0cb\" stroke-width=\"18\" stroke-linecap=\"round\"/><path d=\"M210 28l8-17m-76 34-14-13m164 13 14-13\" stroke=\"#ffe58a\" stroke-width=\"8\" stroke-linecap=\"round\"/>",
"laban-lang":"<path d=\"M210 48L236 94 288 84 267 135 307 169 252 180 244 235 210 192 176 235 168 180 113 169 153 135 132 84 184 94Z\" fill=\"#ffd15c\" stroke=\"#8b5a35\" stroke-width=\"10\" stroke-linejoin=\"round\"/><path d=\"M181 145q14-12 28 0m9 0q14-12 28 0\" fill=\"none\" stroke=\"#654536\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M187 169q23 18 46 0\" fill=\"none\" stroke=\"#9c4c59\" stroke-width=\"7\" stroke-linecap=\"round\"/><path d=\"M105 104l-18-18m228 18 18-18\" stroke=\"#ff8db8\" stroke-width=\"10\" stroke-linecap=\"round\"/>",
"teka-muna":"<path d=\"M210 54Q153 54 153 115V206Q153 238 184 238H236Q267 238 267 206V115Q267 54 210 54Z\" fill=\"#f1c39e\" stroke=\"#70485a\" stroke-width=\"10\"/><path d=\"M177 140q14-13 28 0m10 0q14-13 28 0\" fill=\"none\" stroke=\"#493b35\" stroke-width=\"8\" stroke-linecap=\"round\"/><path d=\"M187 175q23 16 46 0\" fill=\"none\" stroke=\"#9c4c59\" stroke-width=\"7\" stroke-linecap=\"round\"/><path d=\"M121 126l-20-20m198 20 20-20\" stroke=\"#fff\" stroke-width=\"10\" stroke-linecap=\"round\"/><path d=\"M95 76l10-18 10 18-10 18zm210 0 10-18 10 18-10 18z\" fill=\"#ffd86e\"/>",
"goodnight-beh":"<path d=\"M210 42Q158 42 147 101Q137 159 184 204Q232 246 280 207Q226 213 208 171Q190 132 219 98Q239 72 269 73Q245 42 210 42Z\" fill=\"#ffe08a\" stroke=\"#805d39\" stroke-width=\"10\"/><circle cx=\"194\" cy=\"132\" r=\"6\" fill=\"#805d39\"/><path d=\"M202 150q15 12 28 0\" fill=\"none\" stroke=\"#805d39\" stroke-width=\"7\" stroke-linecap=\"round\"/><path d=\"M300 70l8-17 8 17 17 8-17 8-8 17-8-17-17-8zM112 150l6-13 6 13 13 6-13 6-6 13-6-13-13-6z\" fill=\"#fff\" stroke=\"#fff\" stroke-width=\"3\"/>",
"kainis-beh":undefined,
"luh-beh":undefined,
"good-vibes":undefined,
"labyu-beh":undefined,
"sige-na":undefined,
"kaya-mo-yan":undefined,
"teka-lang":undefined,
"sana-ol":undefined,
"solid-beh":undefined,
"shet-beh":undefined,
"sorry-beh":undefined,
"bye-muna":undefined
};
const artMarkup=art[s.id]||art["omg-beh"];
const label=esc(s.label);
const fontSize=s.label.length>12?25:s.label.length>9?29:35;
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="420" height="340" viewBox="0 0 420 340"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+s.accent+'"/><stop offset="1" stop-color="#3c285e"/></linearGradient><filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="5"/></filter></defs><ellipse cx="210" cy="304" rx="115" ry="12" fill="#160d25" opacity=".2" filter="url(#shadow)"/><path d="M55 94Q33 47 88 36Q137 4 210 25Q287 3 333 42Q390 42 370 110Q403 178 365 226Q385 287 302 296Q210 329 122 296Q35 301 55 225Q16 160 55 94Z" fill="#fff" stroke="#3a2850" stroke-width="13" stroke-linejoin="round"/><path d="M68 99Q48 57 96 51Q145 20 210 40Q284 18 322 57Q372 55 354 116Q384 180 351 220Q367 276 296 280Q210 311 130 281Q55 286 70 220Q38 160 68 99Z" fill="url(#bg)" stroke="#e7d6ff" stroke-width="5" stroke-linejoin="round"/><g>'+artMarkup+'</g><path d="M84 74l10-17 10 17-10 17zM315 75l10-17 10 17-10 17z" fill="#ffe89a" stroke="#fff" stroke-width="3"/><text x="210" y="270" text-anchor="middle" font-family="Trebuchet MS,Arial,sans-serif" font-size="'+fontSize+'" font-weight="1000" letter-spacing=".4" fill="#fff" stroke="#34204c" stroke-width="8" paint-order="stroke" stroke-linejoin="round">'+label+'</text></svg>';
return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
stickers.forEach(s=>s.src=svgFor(s));
window.BTStickerCatalog=stickers;
const cats=["Lahat","Kalokohan","Lambing","Drama","Patama","Araw-araw","Bongga","Paborito","Kamakailan"];
const favKey="bt_sticker_favorites_v1",recentKey="bt_sticker_recent_v1";
function read(key){try{return JSON.parse(localStorage.getItem(key)||"[]").filter(x=>typeof x==="string")}catch(_){return[]}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value.slice(0,30)))}catch(_){}}
let active="Lahat",search="",backdrop=null;
function openPicker(targetMode){if(backdrop){backdrop.remove();backdrop=null;return;}
backdrop=document.createElement("div");backdrop.className="bt-sticker-backdrop";backdrop.innerHTML='<section class="bt-sticker-picker" role="dialog" aria-modal="true" aria-label="Tambayanverse stickers"><header class="bt-sticker-head"><div><strong>Mga Beh! 💜</strong><small>Vol. 1 + Vol. 2 · 36 reactions</small></div><button type="button" class="bt-sticker-close" aria-label="Isara">×</button></header><div class="bt-sticker-tools"><input class="bt-sticker-search" type="search" placeholder="Hanapin ang sticker…" aria-label="Hanapin ang sticker"></div><nav class="bt-sticker-tabs" aria-label="Sticker categories"></nav><div class="bt-sticker-grid"></div></section>';
document.body.appendChild(backdrop);
const panel=backdrop.querySelector(".bt-sticker-picker"),tabs=backdrop.querySelector(".bt-sticker-tabs"),grid=backdrop.querySelector(".bt-sticker-grid"),input=backdrop.querySelector(".bt-sticker-search");
function renderTabs(){tabs.replaceChildren();cats.forEach(cat=>{const b=document.createElement("button");b.type="button";b.className="bt-sticker-tab";b.textContent=cat;b.setAttribute("aria-pressed",String(active===cat));b.onclick=()=>{active=cat;renderTabs();renderGrid()};tabs.appendChild(b)})}
function renderGrid(){grid.replaceChildren();let list=stickers.filter(s=>{const q=search.toLowerCase();const ok=!q||s.label.toLowerCase().includes(q)||s.category.toLowerCase().includes(q);if(!ok)return false;if(active==="Paborito")return read(favKey).includes(s.id);if(active==="Kamakailan")return read(recentKey).includes(s.id);return active==="Lahat"||s.category===active});if(active==="Kamakailan")list.sort((a,b)=>read(recentKey).indexOf(a.id)-read(recentKey).indexOf(b.id));if(!list.length){grid.innerHTML='<p class="bt-sticker-empty">Wala pang sticker dito. Pumili muna sa ibang koleksyon. 💜</p>';return;}list.forEach(s=>{const card=document.createElement("div");card.className="bt-sticker-card";const b=document.createElement("button");b.type="button";b.className="bt-sticker-choice";b.innerHTML='<img alt="" src="'+s.src+'"><span>'+esc(s.label)+'</span>';b.onclick=()=>{write(recentKey,[s.id,...read(recentKey).filter(x=>x!==s.id)]);document.dispatchEvent(new CustomEvent("bt:send-sticker",{detail:{id:s.id,target:targetMode}}));close();};const fav=document.createElement("button");fav.type="button";fav.className="bt-sticker-fav";const updateFav=()=>{const yes=read(favKey).includes(s.id);fav.textContent=yes?"★":"☆";fav.setAttribute("aria-label",yes?"Alisin sa paborito":"Idagdag sa paborito");};updateFav();fav.onclick=e=>{e.stopPropagation();const now=read(favKey);write(favKey,now.includes(s.id)?now.filter(x=>x!==s.id):[s.id,...now]);updateFav();if(active==="Paborito")renderGrid();};card.append(b,fav);grid.appendChild(card)})}
function close(){backdrop?.remove();backdrop=null}
backdrop.querySelector(".bt-sticker-close").onclick=close;
backdrop.addEventListener("click",e=>{if(e.target===backdrop)close()});
input.addEventListener("input",()=>{search=input.value;renderGrid()});
renderTabs();renderGrid();input.focus();
}
function ensureButton(container,targetMode,existingRoot){
if(!container)return;
let b=existingRoot?.querySelector(".bt-sticker-open")||container.querySelector(".bt-sticker-open");
if(!b){
b=document.createElement("button");
b.type="button";b.className="bt-sticker-open";b.textContent="✨";
b.title="Mga sticker";b.setAttribute("aria-label","Buksan ang sticker collection");
b.addEventListener("click",()=>openPicker(targetMode));
}
if(b.parentElement!==container)container.appendChild(b);
}
function scan(){
const room=document.getElementById("onlineMessageForm");
if(room){
const actions=room.querySelector(".online-compose-actions");
ensureButton(actions||room,"room",room);
}
const dmWindow=document.getElementById("btDmWindow");
const dmTools=dmWindow?.querySelector(".bt-dm-tools");
if(dmTools)ensureButton(dmTools,"dm",dmWindow);
}
function scheduleScan(){
scan();
requestAnimationFrame(scan);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",scheduleScan,{once:true});else scheduleScan();
new MutationObserver(scheduleScan).observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener("load",scheduleScan,{once:true});

})();
