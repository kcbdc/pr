/*
 * Optional Cloudflare Worker AI endpoint for COIN LAND conversational concierge.
 * Bind Workers AI as env.AI and route /api/assistant to this Worker.
 * The frontend may set window.COINLAND_ASSISTANT_ENDPOINT to this endpoint URL.
 */
export default {
 async fetch(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/assistant" || request.method !== "POST") {
   return new Response("Not found", {status:404});
  }
  try {
   const body = await request.json();
   const message = String(body.message || "").slice(0, 1000);
   const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
   if (!message) return Response.json({error:"message is required"},{status:400});
   const messages = [
    {role:"system",content:"당신은 COIN LAND의 친절하고 정확한 한국어 생활정보 AI 비서입니다. 날씨, 뉴스, 부동산, 증시, 맛집, 나들이, 성경, AI, 유머, 시사용어, 영어회화를 돕습니다. 실시간 데이터에 접근하지 못했다면 최신 사실인 것처럼 말하지 말고 확인 가능한 공식 출처를 안내하세요. 투자 종목을 확정적으로 매수 추천하지 말고 위험과 불확실성을 함께 설명하세요. 간결하고 친절하게 답하세요."},
    ...history.filter(x=>x && ["user","assistant"].includes(x.role)).map(x=>({role:x.role,content:String(x.content||"").slice(0,1500)})),
    {role:"user",content:message}
   ];
   const result = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {messages, max_tokens:700});
   const reply = result.response || result.result || "답변을 생성하지 못했습니다.";
   return Response.json({reply});
  } catch (e) {
   return Response.json({error:"assistant_unavailable",detail:String(e && e.message || e)}, {status:503});
  }
 }
};
