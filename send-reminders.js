import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
if (![SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY].every(Boolean)) throw new Error("Missing required environment secrets");
const supabase=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY);
webpush.setVapidDetails(VAPID_SUBJECT||"mailto:admin@example.com",VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY);

const now=new Date();
const localParts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Bratislava",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now);
const part=k=>localParts.find(x=>x.type===k)?.value;
const today=`${part("year")}-${part("month")}-${part("day")}`;
const hour=Number(part("hour")),minute=Number(part("minute"));
if(hour!==7 || minute>14){console.log(`Not reminder window: ${today} ${hour}:${minute}`);process.exit(0)}

const {data:users,error:userErr}=await supabase.from("push_subscriptions").select("user_id,endpoint,subscription");
if(userErr)throw userErr;
const ids=[...new Set((users||[]).map(x=>x.user_id))];
for(const uid of ids){
 const {data:rows,error}=await supabase.from("planner_entries").select("kind,title,school_class,subject,event_date").eq("user_id",uid).eq("event_date",today);
 if(error){console.error(error);continue}
 if(!rows?.length)continue;
 // Store a daily marker so the quarter-hour cron cannot send duplicates.
 const marker=`${uid}:${today}`;
 const {data:claimed,error:claimErr}=await supabase.from("push_daily_sends").insert({marker}).select("marker").maybeSingle();
 if(claimErr || !claimed)continue;
 const body=rows.slice(0,5).map(x=>`${x.school_class} · ${x.subject} · ${x.kind}: ${x.title}`).join(" | ");
 const payload=JSON.stringify({title:"Dobré ráno! Tvoj učiteľský plán",body:rows.length>5?`${body} (+ ďalšie)` : body});
 const subs=users.filter(x=>x.user_id===uid);
 for(const s of subs){try{await webpush.sendNotification(s.subscription,payload)}catch(e){console.error("Push failed",e.statusCode,e.message);if(e.statusCode===404||e.statusCode===410)await supabase.from("push_subscriptions").delete().eq("endpoint",s.endpoint)}}
}
