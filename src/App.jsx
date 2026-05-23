import { useState, useEffect, useCallback, useRef } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// REAL-TIME CROSS-DEVICE SYNC via JSONBin.io
//
// Credentials are read from Vite env vars at build time. Set them in a local
// `.env` file (see .env.example) for dev, and in your Vercel project settings
// (Environment Variables) for production:
//   VITE_JSONBIN_BIN_ID = your Bin ID (e.g. 6660abcd1234ef001234)
//   VITE_JSONBIN_KEY    = your Master Key (e.g. $2a$10$abc...)
// ─────────────────────────────────────────────────────────────────────────────
const JSONBIN_ID  = import.meta.env.VITE_JSONBIN_BIN_ID || "";
const JSONBIN_KEY = import.meta.env.VITE_JSONBIN_KEY    || "";
const POLL_MS     = 6000; // poll every 6 seconds

// ─── DATA ────────────────────────────────────────────────────────────────────
const VENDORS = [
  { id:"v1",  name:"Nadaswaram",            spoc:"Pappanna",           phone:"919663159429", icon:"🎺" },
  { id:"v2",  name:"Mantapa Decoration",    spoc:"Rakesh K",           phone:"917996226904", icon:"🌸" },
  { id:"v3",  name:"Camera Crew",           spoc:"Murali",             phone:"919886763381", icon:"📸" },
  { id:"v4",  name:"Car Driver",            spoc:"Srini",              phone:"919731812428", icon:"🚗" },
  { id:"v5",  name:"Bus Driver",            spoc:"Mohan",              phone:"918792197526", icon:"🚌" },
  { id:"v6",  name:"Krishna Sagar Hotel",   spoc:"Rakshith",           phone:"918904917391", icon:"🏨" },
  { id:"v7",  name:"Mantapa Manager",       spoc:"Arun",               phone:"919700537494", icon:"🏛️" },
  { id:"v8",  name:"Non-Veg Catering (Tue)",spoc:"Devaraj",            phone:"919036444875", icon:"🍛" },
  { id:"v9",  name:"Thirumeni (Priest)",    spoc:"Ishwaran Namboodri", phone:"919483549686", icon:"🙏" },
  { id:"v10", name:"Makeup Artist",         spoc:"Roopa",              phone:"919980333433", icon:"💄" },
  { id:"v11", name:"Mantapa Catering",      spoc:"KPK Das",            phone:"919845037381", icon:"🍽️" },
];

const INTERNAL_ROLES = [
  { id:"r1",  role:"Reception Pannineer Girls",   desc:"Welcome guests by spraying rose water at entrance",               people:"Pranathi + 2 more",                                           date:"Sun 24-May · All day",      vacancies:2, icon:"🌹" },
  { id:"r2",  role:"Thaalam Girls",               desc:"Traditional Kerala welcome with decorated thalams & lamps",        people:"RT Nagar Giri's Daughter, Chinnu, Minnu, Kavya",              date:"Sun 24-May · 10:00am",      vacancies:5, icon:"🪔" },
  { id:"r3",  role:"On-Stage Crowd Controller",   desc:"Manage guest movement on stage during ceremonies",                 people:"Santhoshkannan, Vijay, RT Nagar Giri, Priyanka",              date:"Sun 24-May · All day",      vacancies:0, icon:"🎙️" },
  { id:"r4",  role:"Entrance Welcomer",           desc:"Receive & greet guests at venue entrance",                         people:"Manoj, Rakesh, Pampavasan, Sudha, Soman Nair, Hari, Sunil",  date:"Sun 24-May · 9:30–10:15am", vacancies:0, icon:"🚪" },
  { id:"r5",  role:"Lunch Organisers",            desc:"Manage dining, seating and food service coordination",             people:"Sunil, Manoj, Rakesh",                                        date:"Sun 24-May · 11:30am+",     vacancies:0, icon:"🍽️" },
  { id:"r6",  role:"Stage Gift Reception",        desc:"Receive gifts & bouquets from guests on wedding stage",            people:"Ambili, Anusha",                                              date:"Sun 24-May · All day",      vacancies:1, icon:"🎁" },
  { id:"r7",  role:"Wedding DJ / Music Coord.",   desc:"Manage music & entertainment for Sangeet and Wedding",             people:"Akshay, Vijay",                                               date:"Sat 23 + Sun 24-May",       vacancies:0, icon:"🎧" },
  { id:"r8",  role:"Amai Vilakku Holder",         desc:"Carry traditional Aamai Vilakku during Sweekarnams",              people:"Mrs. Jyothi Sunil",                                           date:"Sun 24-May · 10:00am",      vacancies:0, icon:"🪔" },
  { id:"r9",  role:"Nila Vilakku Holder",         desc:"Carry Nila Vilakku during Groom's & Bride's Sweekarnams",         people:"Mrs. Lekha Murali",                                           date:"Sun 24-May · 10:00am",      vacancies:0, icon:"🕯️" },
  { id:"r10", role:"Ashtamangalyam Bearer",       desc:"Carry & present Ashtamangalyam during Sweekarnams",               people:"Jayasree or Rekha",                                           date:"Sun 24-May · 10:00am",      vacancies:0, icon:"✨" },
  { id:"r11", role:"Sweekarnam Assistants",       desc:"Hold kindi, mala, chandan & towel during Sweekaranam",            people:"3 vacancies open",                                            date:"Sun 24-May · 10:00am",      vacancies:3, icon:"🌺" },
  { id:"r12", role:"Couple Escort",               desc:"Escort newlyweds to Groom's place in convoy car",                 people:"Akshay, Dr. Sathchith, Dr. Prathibha, Driver Srini",          date:"Sun 24-May · 2:15pm",       vacancies:0, icon:"🚗" },
  { id:"r13", role:"Off-Stage Crowd Coordinator", desc:"Greet guests and coordinate floor crowd movement",                 people:"Suma and Sunil Bangalore",                                    date:"Sun 24-May · All day",      vacancies:0, icon:"🤝" },
  { id:"r14", role:"Floor Director",              desc:"Coordinate across vendors & teams for seamless execution",         people:"Ayyappa",                                                     date:"Sun 24-May · All day",      vacancies:0, icon:"📋" },
  { id:"r15", role:"Assistant Floor Director",    desc:"Assist the Floor Director",                                        people:"1 vacancy open",                                              date:"Sun 24-May · All day",      vacancies:1, icon:"📌" },
];

const DEFAULT_TASKS = [
  { id:"t1",  task:"Hire Car/driver for Sunday 24th (half day)", owner:"Narayanan Kutty", deadline:"Sat 23-May", status:"pending" },
  { id:"t2",  task:"NELLU, THALLAM-10, PanineerPidi-2, Thattu-2, Palaga-2, Cheppu-2", owner:"Ayyappa", deadline:"Sat 23-May", status:"done" },
  { id:"t3",  task:"Paakku-30", owner:"Ayyappa", deadline:"Sat 23-May", status:"done" },
  { id:"t4",  task:"Hire 35-seater Bus", owner:"Narayanan Kutty", deadline:"Sat 23-May", status:"done" },
  { id:"t5",  task:"Bride Side Party Arrangements (Tue 26): 50 Chairs, 10 Tables, Shamiyana Walls, 1 Sink, 2 Table Rolls, 10 Dustbin Bags, 10 Tissue Packets, 50 Ice Creams, Soft Drinks, 100 Juice Cups, 2 Handwashes", owner:"Manoj Kumar", deadline:"Sat 23-May", status:"done" },
  { id:"t6",  task:"Nadaswaram team reminder call", owner:"Ayyappa", deadline:"Sat 23-May", status:"done" },
  { id:"t7",  task:"AmaiVelakku + Para + Kindi + Velakku items ready", owner:"Ambili", deadline:"Sat 23-May", status:"done" },
  { id:"t8",  task:"Coconut Pookola", owner:"Narayanan Kutty", deadline:"Sat 23-May", status:"done" },
  { id:"t9",  task:"Pooja Items: Oil 2L, Thiri, Matchbox, Panineer, Vilakkus, Para, Kindi, Nellu, Thallam, Panineerpidi, Thattu, Palaga, Pakku, Cheppu, Agarbatti, Karpooram, Kumkum, Chandan, Turmeric, Rice Akshatam, Ganapathi items, Vettu Katthi, Mat, Palaga Mundus, Thorttu Towel", owner:"Narayanan Kutty / Akshay", deadline:"Sat 23-May", status:"90% arranged" },
  { id:"t10", task:"Flowers: 3 Garlands + 3 Bouquets", owner:"Decoration Team", deadline:"Sat 23-May", status:"informed" },
  { id:"t11", task:"Groom Sweekarnam items: Kindi, Palaga, Thorttu, Chandan, Garland, Bouquet, Amai Velakku–Jyothi, Ashtamangalyam–Jayasree, Nila Vilakku–Lekha, 9 Thallam", owner:"Akshay, Jyothi, Lekha, Jayasree, Rekha, Thallam Team", deadline:"Sun 24-May", status:"almost done" },
];

const DEFAULT_ACTS = {
  preEvent: [
    { id:"pe1", time:"10:00am", title:"Thambula Packing", owner:"4 Helpers", side:"bride", status:"pending", loc:"Home (Apts)", icon:"📦", notes:"" },
    { id:"pe2", time:"7:00pm", title:"Submit Para + Nellu + Thalam + PanineerPidi + 4 Thattu + 2 Palagas + 20 Paaks", owner:"Ayyappa", side:"bride", status:"pending", loc:"Krishna Sagar Hotel", icon:"🛕", notes:"" },
    { id:"pe3", time:"7:00pm", title:"Submit AmaiVelakku + Para + Kindi + Velakkus", owner:"Ambili", side:"bride", status:"done", loc:"Krishna Sagar Hotel", icon:"🪔", notes:"" },
  ],
  sangeet: [
    { id:"s1", time:"5:30pm", title:"Camera Crew arrives at Home", owner:"Camera Crew (Murali)", side:"vendor", status:"pending", loc:"Home (Apts)", icon:"📸", notes:"Murali: 9886763381" },
    { id:"s2", time:"7:00–9:00pm", title:"Dakshina + Dance/Music + Dinner", owner:"70 Guests", side:"both", status:"pending", loc:"Krishna Sagar Hotel", icon:"🎵", notes:"All relatives expected before 7pm" },
  ],
  wedding: [
    { id:"w1",  time:"6:00am",        title:"Camera Crew reaches Home",                         owner:"Camera Crew (Murali)",       side:"vendor", status:"pending",   loc:"Home (Apts)",    icon:"📸", notes:"" },
    { id:"w2",  time:"6:00am",        title:"Bride departs to Mantapa",                         owner:"Bride + B'Maids",            side:"bride",  status:"pending",   loc:"Home (Apts)",    icon:"👰", notes:"" },
    { id:"w3",  time:"7:00am",        title:"Bride Makeup Starts",                              owner:"Makeup Artist – Roopa",      side:"vendor", status:"pending",   loc:"Mantapa",        icon:"💄", notes:"Roopa: 9980333433" },
    { id:"w4",  time:"8:00am",        title:"Shift Thamboolams + Stage Pooja Items to Mantapa", owner:"Akshay + 2 people",         side:"bride",  status:"pending",   loc:"Home → Mantapa", icon:"📦", notes:"" },
    { id:"w5",  time:"8:00am",        title:"Breakfast for Kerala Guests (20 people)",          owner:"Narayanan Kutty",            side:"bride",  status:"cancelled", loc:"Home (Apts)",    icon:"🍳", notes:"CANCELLED" },
    { id:"w6",  time:"8:30am",        title:"Thirumeni Arrival",                                owner:"Ishwaran Namboodri",         side:"vendor", status:"pending",   loc:"Mantapa",        icon:"🙏", notes:"9483549686" },
    { id:"w7",  time:"8:45am",        title:"Nadaswaram Crew Arrival (3–4 members)",            owner:"Nadaswaram – Pappanna",      side:"vendor", status:"pending",   loc:"Mantapa",        icon:"🎺", notes:"9663159429" },
    { id:"w8",  time:"9:00am",        title:"All Relatives at Mantapa",                         owner:"All Relatives",              side:"both",   status:"pending",   loc:"Mantapa",        icon:"🏛️", notes:"Must arrive by 9am" },
    { id:"w9",  time:"9:00am",        title:"Bride Makeup Completes",                           owner:"Makeup Artist – Roopa",      side:"vendor", status:"pending",   loc:"Mantapa",        icon:"✨", notes:"" },
    { id:"w10", time:"9:00–10:00am",  title:"Bride Photoshoot",                                 owner:"Camera Crew (Murali)",       side:"vendor", status:"pending",   loc:"Mantapa",        icon:"📷", notes:"" },
    { id:"w11", time:"9:00am",        title:"Stage Setup — Arrange the Stage",                  owner:"4 Relatives",                side:"both",   status:"pending",   loc:"Mantapa",        icon:"🏛️", notes:"" },
    { id:"w12", time:"9:45am",        title:"Pooja Starts",                                     owner:"Thirumeni",                  side:"vendor", status:"pending",   loc:"Mantapa",        icon:"🔥", notes:"" },
    { id:"w13", time:"9:45am",        title:"Prep Sweekaranam Team",                            owner:"Akshay + Amai",              side:"bride",  status:"pending",   loc:"Mantapa",        icon:"🌺", notes:"Amai Velakku: Jyothi · Nila Vilakku: Lekha · Ashtamangalyam: Jayasree/Rekha" },
    { id:"w14", time:"10:00am",       title:"Pooja Ends",                                       owner:"Thirumeni",                  side:"vendor", status:"pending",   loc:"Mantapa",        icon:"🙏", notes:"" },
    { id:"w15", time:"10:00am",       title:"Groom Sweekaranam by Akshay at Entrance",         owner:"Akshay + Amai",              side:"bride",  status:"pending",   loc:"Mantapa",        icon:"🤵", notes:"Jyothi: Amai Vilakku | Lekha: Nila Vilakku | Jayasree/Rekha: Ashtamangalyam" },
    { id:"w16", time:"10:00am",       title:"Prep Bride Sweekaranam",                           owner:"DAD + MOM",                  side:"bride",  status:"pending",   loc:"Mantapa",        icon:"👰", notes:"" },
    { id:"w17", time:"10:15am",       title:"Bride Sweekaranam by DAD + MOM + B'Maids + Thallam", owner:"DAD + MOM + Relatives",  side:"bride",  status:"pending",   loc:"Mantapa",        icon:"🌸", notes:"" },
    { id:"w18", time:"10:20–11:15am", title:"Thallikettu — Muhurtham",                         owner:"Groom + Bride + All",        side:"both",   status:"pending",   loc:"Mantapa",        icon:"💍", notes:"Muhurtham: 10:20–11:15am" },
    { id:"w19", time:"11:00am",       title:"Handover Saree to Makeup Artist for Pre-Pleating",owner:"Mom + Roopa",                side:"bride",  status:"pending",   loc:"Mantapa",        icon:"👗", notes:"" },
    { id:"w20", time:"11:00–11:15am", title:"Bride + Groom Photoshoot",                         owner:"Camera Crew (Murali)",       side:"vendor", status:"pending",   loc:"Mantapa",        icon:"📸", notes:"15 mins slot only" },
    { id:"w21", time:"11:15–11:30am", title:"Palum + Pazhavum Ceremony",                        owner:"Groom + Bride + All",        side:"both",   status:"pending",   loc:"Mantapa",        icon:"🥛", notes:"" },
    { id:"w22", time:"11:30am",       title:"Lunch Starts",                                     owner:"Mantapa Catering – KPK Das", side:"vendor", status:"pending",   loc:"Mantapa",        icon:"🍛", notes:"Lunch Organisers: Sunil, Manoj, Rakesh" },
    { id:"w23", time:"11:30am",       title:"Reception Starts",                                 owner:"All",                        side:"both",   status:"pending",   loc:"Mantapa",        icon:"🎊", notes:"Stage Gift Girls: Ambili, Anusha" },
    { id:"w24", time:"1:15pm",        title:"Reception Stops",                                  owner:"All",                        side:"both",   status:"pending",   loc:"Mantapa",        icon:"🔔", notes:"" },
    { id:"w25", time:"1:15pm",        title:"Bride + Groom Lunch",                              owner:"Mantapa Catering",           side:"vendor", status:"pending",   loc:"Mantapa",        icon:"🍽️", notes:"" },
    { id:"w26", time:"1:30pm",        title:"Bride Dress Change",                               owner:"Makeup Artist – Roopa",      side:"vendor", status:"pending",   loc:"Mantapa",        icon:"👗", notes:"" },
    { id:"w27", time:"1:45pm",        title:"Bride + Groom Photoshoot",                         owner:"Camera Crew (Murali)",       side:"vendor", status:"pending",   loc:"Mantapa",        icon:"📷", notes:"" },
    { id:"w28", time:"2:15pm",        title:"Bride Send-off — Departs to Groom's Place",       owner:"All",                        side:"both",   status:"pending",   loc:"Mantapa",        icon:"😢", notes:"" },
    { id:"w29", time:"2:15pm",        title:"Convoy: +1 Car Follows Bride",                    owner:"Akshay + Dr. Sathchith + Dr. Prathibha + Srini", side:"bride", status:"pending", loc:"Mantapa", icon:"🚗", notes:"Driver Srini: 9731812428" },
  ],
  reception: [
    { id:"gr1", time:"9:45am",       title:"Girl's Side Relatives Reach Jakkur Home",  owner:"Relatives (~60 people)", side:"bride",  status:"pending", loc:"Home (Jakkur)",         icon:"👨‍👩‍👧‍👦", notes:"~60 people" },
    { id:"gr2", time:"10:00am",      title:"35-Seater Bus Arrives",                    owner:"Bus Driver – Mohan",     side:"vendor", status:"pending", loc:"Home (Apts)",           icon:"🚌", notes:"Mohan: 8792197526" },
    { id:"gr3", time:"10:30am",      title:"Bus + Personal Cars Depart to Hotel",      owner:"Bus Driver – Mohan",     side:"vendor", status:"pending", loc:"Home (Apts)",           icon:"🚗", notes:"" },
    { id:"gr4", time:"12:30pm",      title:"Bus Reaches Destination Hotel",            owner:"Bus Driver – Mohan",     side:"vendor", status:"pending", loc:"Hotel",                 icon:"🏨", notes:"" },
    { id:"gr5", time:"12:30–2:30pm", title:"Reception + Lunch at Hotel",               owner:"Groom's Side",           side:"groom",  status:"pending", loc:"Hotel",                 icon:"🎊", notes:"" },
    { id:"gr6", time:"2:30–3:00pm",  title:"Checkout Hotel — Bus + Cars Disperse",     owner:"Relatives",              side:"both",   status:"pending", loc:"Hotel",                 icon:"🔔", notes:"" },
    { id:"gr7", time:"4:00pm",       title:"Tea + Snacks for Bus Travellers",          owner:"Narayanan Kutty",        side:"bride",  status:"pending", loc:"Swathi Hotel (Jakkur)", icon:"☕", notes:"" },
    { id:"gr8", time:"5:00–5:30pm",  title:"Back to Jakkur Home — Relatives Disperse",owner:"Bus Driver – Mohan",     side:"vendor", status:"pending", loc:"Home (Apts)",           icon:"🏠", notes:"" },
  ],
  bridePlace: [
    { id:"bp1", time:"11:30am", title:"Welcome Groom's Family",   owner:"Narayanan Kutty", side:"bride", status:"pending", loc:"Home (Apts)", icon:"🤝", notes:"35 groom + 15 bride relatives" },
    { id:"bp2", time:"12:00pm", title:"Lunch",                    owner:"Narayanan Kutty", side:"bride", status:"pending", loc:"Home (Apts)", icon:"🍛", notes:"Non-veg catering: Devaraj 9036444875" },
    { id:"bp3", time:"3:00pm",  title:"Groom's Family Disperses", owner:"Narayanan Kutty", side:"both",  status:"pending", loc:"Home (Apts)", icon:"👋", notes:"" },
  ],
};

const STATUS_META = {
  "done":         { label:"Done",        color:"#25D366", bg:"rgba(37,211,102,0.15)"  },
  "in-progress":  { label:"In Progress", color:"#ffc800", bg:"rgba(255,200,0,0.15)"   },
  "pending":      { label:"Pending",     color:"#9b8fe4", bg:"rgba(155,143,228,0.15)" },
  "cancelled":    { label:"Cancelled",   color:"#ff5050", bg:"rgba(255,80,80,0.15)"   },
  "almost done":  { label:"Almost Done", color:"#f4a261", bg:"rgba(244,162,97,0.15)"  },
  "90% arranged": { label:"90% Done",    color:"#f4a261", bg:"rgba(244,162,97,0.15)"  },
  "informed":     { label:"Informed",    color:"#7ec8a4", bg:"rgba(126,200,164,0.15)" },
  "collected":    { label:"Collected",   color:"#25D366", bg:"rgba(37,211,102,0.15)"  },
};

const SIDE_META = {
  bride:  { label:"👰 Bride's", color:"#ffb6c1" },
  groom:  { label:"🤵 Groom's", color:"#add8e6" },
  vendor: { label:"🔧 Vendor",  color:"#d4af8c" },
  both:   { label:"👥 Both",    color:"#aaa"    },
};

const EVENT_META = {
  preEvent:   { label:"Pre-Event",   date:"Saturday, 23 May",         icon:"📦", color:"#e9c46a", tab:"Pre-Event"   },
  sangeet:    { label:"Sangeet",     date:"Saturday Evening, 23 May",  icon:"🎵", color:"#ffb6c1", tab:"Sangeet"     },
  wedding:    { label:"Wedding Day", date:"Sunday, 24 May",            icon:"💍", color:"#add8e6", tab:"Wedding Day" },
  reception:  { label:"Reception",  date:"Monday, 25 May",            icon:"🎊", color:"#b7e4c7", tab:"Reception"   },
  bridePlace: { label:"At Bride's", date:"Tuesday, 26 May",           icon:"🏠", color:"#d4b4fe", tab:"At Bride's"  },
};

const WA_TEMPLATES = {
  assigned: (n,t,time) => `Hi ${n}! 🙏 You've been assigned: *${t}* at ${time}. Please confirm. — Wedding Team 💕`,
  reminder: (n,t,time) => `Hi ${n}! ⏰ Reminder — *${t}* is at ${time}. Please be ready! 🌸`,
  update:   (n,t)      => `Hi ${n}! Quick check-in on *${t}*. Can you share a status update? 🙏`,
  thankyou: (n,t)      => `Thank you ${n}! 🌟 Amazing job with *${t}*! 💐`,
};

const STATUS_CYCLE = {
  "pending":"in-progress","in-progress":"done","done":"pending",
  "cancelled":"pending","almost done":"done","90% arranged":"done","informed":"done","collected":"done"
};

const TABS    = ["Dashboard","Pre-Event","Sangeet","Wedding Day","Reception","At Bride's","Tasks","Roles","Vendors"];
const ACT_TABS = ["Pre-Event","Sangeet","Wedding Day","Reception","At Bride's"];
const TAB_KEY  = { "Pre-Event":"preEvent","Sangeet":"sangeet","Wedding Day":"wedding","Reception":"reception","At Bride's":"bridePlace" };

// ─── JSONBIN API ──────────────────────────────────────────────────────────────
const isConfigured = () => JSONBIN_ID.length > 0 && JSONBIN_KEY.length > 0;

const readBin = async () => {
  const res = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_ID}/latest`, {
    headers: { "X-Master-Key": JSONBIN_KEY }
  });
  if (!res.ok) throw new Error(`Read failed: ${res.status}`);
  const json = await res.json();
  return json.record;
};

const writeBin = async (data) => {
  const res = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_ID}`, {
    method: "PUT",
    headers: { "Content-Type":"application/json", "X-Master-Key": JSONBIN_KEY },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`Write failed: ${res.status}`);
  return res.json();
};

// ─── WA MODAL ────────────────────────────────────────────────────────────────
function WAModal({ name, phone, activity, onClose }) {
  const [tmpl,setTmpl] = useState("assigned");
  const [msg,setMsg]   = useState(WA_TEMPLATES.assigned(name, activity?.title||"your task", activity?.time||""));
  const [sent,setSent] = useState(false);
  const choose = t => { setTmpl(t); setMsg(WA_TEMPLATES[t](name, activity?.title||"your task", activity?.time||"")); };
  const send = () => { window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,"_blank"); setSent(true); setTimeout(onClose,1500); };
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(8,8,20,0.93)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(8px)"}}>
      <div style={{background:"linear-gradient(145deg,#1c1228,#120e22)",border:"1px solid rgba(212,175,140,0.25)",borderRadius:22,padding:28,width:"min(480px,93vw)",boxShadow:"0 40px 100px rgba(0,0,0,0.7)"}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
          <div style={{width:42,height:42,borderRadius:"50%",background:"#25D366",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>💬</div>
          <div>
            <div style={{color:"#f5e6d3",fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:600}}>{name}</div>
            <div style={{color:"#d4af8c",fontSize:11}}>+{phone}</div>
          </div>
          <button onClick={onClose} style={{marginLeft:"auto",background:"none",border:"none",color:"#666",fontSize:22,cursor:"pointer"}}>✕</button>
        </div>
        {activity && <div style={{background:"rgba(212,175,140,0.07)",border:"1px solid rgba(212,175,140,0.15)",borderRadius:10,padding:"8px 13px",marginBottom:12,fontSize:12,color:"#d4af8c"}}>{activity.icon} <strong>{activity.title}</strong> · {activity.time}</div>}
        <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12}}>
          {Object.keys(WA_TEMPLATES).map(t=><button key={t} onClick={()=>choose(t)} style={{padding:"5px 12px",borderRadius:20,fontSize:11,cursor:"pointer",textTransform:"capitalize",fontFamily:"inherit",background:tmpl===t?"rgba(212,175,140,0.2)":"rgba(255,255,255,0.04)",border:`1px solid ${tmpl===t?"#d4af8c":"rgba(255,255,255,0.1)"}`,color:tmpl===t?"#d4af8c":"#888"}}>{t}</button>)}
        </div>
        <textarea value={msg} onChange={e=>setMsg(e.target.value)} rows={4} style={{width:"100%",background:"rgba(255,255,255,0.04)",border:"1px solid rgba(212,175,140,0.18)",borderRadius:12,padding:12,color:"#f5e6d3",fontSize:13,resize:"vertical",fontFamily:"inherit",boxSizing:"border-box",lineHeight:1.6}}/>
        <button onClick={send} style={{marginTop:12,width:"100%",padding:13,borderRadius:12,border:"none",cursor:"pointer",background:sent?"#25D366":"linear-gradient(135deg,#25D366,#128C7E)",color:"#fff",fontSize:14,fontWeight:600,fontFamily:"inherit"}}>{sent?"✓ Opening WhatsApp…":"📱 Send via WhatsApp"}</button>
        <p style={{color:"#555",fontSize:11,textAlign:"center",marginTop:7}}>Opens WhatsApp with pre-filled message</p>
      </div>
    </div>
  );
}

// ─── SETUP SCREEN ─────────────────────────────────────────────────────────────
function SetupScreen() {
  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#0c0a18,#130f24)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,fontFamily:"'DM Sans',sans-serif"}}>
      <div style={{maxWidth:520,width:"100%",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(212,175,140,0.2)",borderRadius:22,padding:36}}>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:28,color:"#f5e6d3",marginBottom:6}}>💍 <em>Anjana Weds Srirag</em></div>
        <div style={{color:"#d4af8c",fontSize:13,marginBottom:28}}>One-time setup to enable real cross-device sync</div>

        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          {[
            { step:"1", text:"Go to", link:"https://jsonbin.io", label:"jsonbin.io", after:" and sign up free (takes 30 sec)" },
            { step:"2", text:'Click "Create Bin" → paste {} → Save. Copy the Bin ID from the URL bar.' },
            { step:"3", text:'Go to Account → API Keys → copy your Master Key.' },
            { step:"4", text:'Set VITE_JSONBIN_BIN_ID and VITE_JSONBIN_KEY in your Vercel project (Environment Variables), then redeploy.' },
          ].map((s,i)=>(
            <div key={i} style={{display:"flex",gap:14,alignItems:"flex-start"}}>
              <div style={{width:28,height:28,borderRadius:"50%",background:"rgba(212,175,140,0.15)",border:"1px solid rgba(212,175,140,0.3)",display:"flex",alignItems:"center",justifyContent:"center",color:"#d4af8c",fontSize:12,fontWeight:700,flexShrink:0}}>{s.step}</div>
              <div style={{color:"#ccc",fontSize:13,lineHeight:1.6,paddingTop:4}}>
                {s.text}{s.link && <> <a href={s.link} target="_blank" rel="noreferrer" style={{color:"#25D366"}}>{s.label}</a></>}{s.after}
              </div>
            </div>
          ))}
        </div>

        <div style={{marginTop:28,background:"rgba(37,211,102,0.07)",border:"1px solid rgba(37,211,102,0.2)",borderRadius:12,padding:16}}>
          <div style={{color:"#25D366",fontSize:13,fontWeight:600,marginBottom:4}}>Why JSONBin?</div>
          <div style={{color:"#888",fontSize:12,lineHeight:1.6}}>It's free, needs no server setup, and gives every device the same shared database. Status changes you make on one phone appear on all others within 6 seconds.</div>
        </div>
      </div>
    </div>
  );
}

// ─── ACTIVITY LIST ────────────────────────────────────────────────────────────
function ActivityList({ list, onWA, onToggle, flashIds }) {
  const [fStatus,setFS]  = useState("all");
  const [fSide,setFSide] = useState("all");
  const filtered = list.filter(a=>(fStatus==="all"||a.status===fStatus)&&(fSide==="all"||a.side===fSide));
  const done = list.filter(a=>a.status==="done").length;
  const inp = {background:"rgba(255,255,255,0.05)",border:"1px solid rgba(212,175,140,0.18)",borderRadius:8,padding:"6px 10px",color:"#f5e6d3",fontSize:12,fontFamily:"inherit",cursor:"pointer",outline:"none"};
  return (
    <div>
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap",alignItems:"center"}}>
        <div style={{height:6,background:"rgba(255,255,255,0.07)",borderRadius:3,overflow:"hidden",flex:1,minWidth:80}}>
          <div style={{height:"100%",width:`${list.length?(done/list.length)*100:0}%`,background:"#d4af8c",borderRadius:3,transition:"width 0.6s"}}/>
        </div>
        <span style={{color:"#888",fontSize:11,whiteSpace:"nowrap"}}>{done}/{list.length} done</span>
        <select value={fSide} onChange={e=>setFSide(e.target.value)} style={inp}>
          <option value="all">All Sides</option>
          <option value="bride">👰 Bride's</option>
          <option value="groom">🤵 Groom's</option>
          <option value="vendor">🔧 Vendor</option>
          <option value="both">👥 Both</option>
        </select>
        <select value={fStatus} onChange={e=>setFS(e.target.value)} style={inp}>
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {filtered.map(act => {
          const sm = STATUS_META[act.status]||STATUS_META["pending"];
          const sd = SIDE_META[act.side]||SIDE_META["both"];
          const flashing = flashIds?.has(act.id);
          return (
            <div key={act.id} className={flashing?"act-row flash":"act-row"} style={{background:"rgba(255,255,255,0.025)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:14,padding:"13px 15px",borderLeft:`3px solid ${sm.color}`,opacity:act.status==="cancelled"?0.5:1,transition:"border-color 0.4s"}}>
              <div style={{display:"flex",alignItems:"flex-start",gap:12,flexWrap:"wrap"}}>
                <div style={{textAlign:"center",minWidth:52}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:13,color:"#d4af8c",lineHeight:1.3}}>{act.time}</div>
                  <div style={{fontSize:22,marginTop:4}}>{act.icon}</div>
                </div>
                <div style={{flex:1,minWidth:160}}>
                  <div style={{fontSize:13,color:act.status==="done"||act.status==="cancelled"?"#555":"#f5e6d3",fontWeight:500,textDecoration:act.status==="done"||act.status==="cancelled"?"line-through":"none",lineHeight:1.45}}>{act.title}</div>
                  <div style={{fontSize:11,color:"#777",marginTop:4}}>📍 {act.loc}</div>
                  <div style={{fontSize:11,color:"#888",marginTop:2}}>👤 {act.owner}</div>
                  {act.notes&&<div style={{fontSize:11,color:"#666",marginTop:4,lineHeight:1.4}}>📝 {act.notes}</div>}
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:5,alignItems:"flex-end",flexShrink:0}}>
                  <span style={{fontSize:10,padding:"3px 10px",borderRadius:10,background:sm.bg,color:sm.color,fontWeight:600,whiteSpace:"nowrap"}}>{sm.label}</span>
                  <span style={{fontSize:10,padding:"2px 8px",borderRadius:10,background:"rgba(255,255,255,0.05)",color:sd.color,whiteSpace:"nowrap"}}>{sd.label}</span>
                  <div style={{display:"flex",gap:5,marginTop:3}}>
                    <button onClick={()=>onToggle(act.id)} style={{padding:"5px 11px",borderRadius:7,border:"1px solid rgba(255,255,255,0.12)",background:"rgba(255,255,255,0.07)",color:"#ddd",fontSize:13,cursor:"pointer",fontWeight:700}}>↻</button>
                    <button onClick={()=>onWA(act)} style={{padding:"5px 10px",borderRadius:7,border:"none",background:"rgba(37,211,102,0.15)",color:"#25D366",fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>💬</button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length===0&&<div style={{color:"#555",textAlign:"center",padding:"28px 0",fontSize:13}}>No activities match this filter</div>}
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,setTab]     = useState("Dashboard");
  const [acts,setActs]   = useState(DEFAULT_ACTS);
  const [tasks,setTasks] = useState(DEFAULT_TASKS);
  const [wa,setWa]       = useState(null);
  const [syncStatus,setSyncStatus] = useState("connecting"); // connecting | live | error
  const [lastSync,setLastSync]     = useState(null);
  const [flashIds,setFlashIds]     = useState(new Set());
  const [saving,setSaving]         = useState(false);
  const lastVersionRef = useRef(null);
  const actsRef  = useRef(DEFAULT_ACTS);
  const tasksRef = useRef(DEFAULT_TASKS);

  useEffect(()=>{ actsRef.current  = acts;  },[acts]);
  useEffect(()=>{ tasksRef.current = tasks; },[tasks]);

  // ── Write to JSONBin ──────────────────────────────────────────────────────
  const persist = useCallback(async (newActs, newTasks) => {
    if (!isConfigured()) return;
    setSaving(true);
    try {
      const payload = { v: Date.now(), acts: newActs, tasks: newTasks };
      await writeBin(payload);
      lastVersionRef.current = payload.v;
      setSyncStatus("live");
      setLastSync(new Date());
    } catch (e) {
      console.error("Write error:", e);
      setSyncStatus("error");
    } finally {
      setSaving(false);
    }
  }, []);

  // ── Poll JSONBin for changes ───────────────────────────────────────────────
  const poll = useCallback(async (isInit=false) => {
    if (!isConfigured()) { setSyncStatus("setup"); return; }
    try {
      const data = await readBin();
      if (!data || !data.acts) {
        // Bin is empty — seed it
        if (isInit) await persist(DEFAULT_ACTS, DEFAULT_TASKS);
        return;
      }
      // Skip if we wrote this version
      if (data.v === lastVersionRef.current) { setSyncStatus("live"); return; }

      // Detect changed IDs → flash them
      if (!isInit && data.acts) {
        const changed = new Set();
        Object.entries(data.acts).forEach(([key,list])=>{
          list.forEach(item=>{
            const old = actsRef.current[key]?.find(x=>x.id===item.id);
            if (old && old.status!==item.status) changed.add(item.id);
          });
        });
        if (changed.size>0) {
          setFlashIds(changed);
          setTimeout(()=>setFlashIds(new Set()),2500);
        }
      }

      lastVersionRef.current = data.v;
      setActs(data.acts);
      setTasks(data.tasks);
      setSyncStatus("live");
      setLastSync(new Date());
    } catch(e) {
      console.error("Poll error:", e);
      setSyncStatus("error");
    }
  }, [persist]);

  useEffect(()=>{
    poll(true);
    const t = setInterval(()=>poll(false), POLL_MS);
    return ()=>clearInterval(t);
  },[poll]);

  // ── Toggle activity ───────────────────────────────────────────────────────
  const toggle = useCallback((key,id)=>{
    setActs(prev=>{
      const next = {...prev,[key]:prev[key].map(x=>x.id!==id?x:{...x,status:STATUS_CYCLE[x.status]||"pending"})};
      persist(next, tasksRef.current);
      return next;
    });
  },[persist]);

  // ── Toggle task ───────────────────────────────────────────────────────────
  const toggleTask = useCallback(id=>{
    setTasks(prev=>{
      const next = prev.map(x=>x.id!==id?x:{...x,status:x.status==="done"?"pending":"done"});
      persist(actsRef.current, next);
      return next;
    });
  },[persist]);

  const getStats = key => ({ total:acts[key].length, done:acts[key].filter(a=>a.status==="done").length });

  const openWA = act => {
    const v = VENDORS.find(v=>act.owner.toLowerCase().includes(v.spoc.toLowerCase())||act.owner.toLowerCase().includes(v.name.toLowerCase().split(" ")[0]));
    setWa(v?{name:v.spoc,phone:v.phone,activity:act}:{name:act.owner.split("+")[0].split("–")[0].split("(")[0].trim(),phone:"919999999999",activity:act});
  };

  if (syncStatus==="setup") return <SetupScreen/>;

  const dotColor = syncStatus==="live"?"#25D366":syncStatus==="connecting"?"#ffc800":"#ff5050";
  const dotLabel = syncStatus==="live"?`Live · ${lastSync?lastSync.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):""}`:syncStatus==="connecting"?"Connecting…":"Sync Error";

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');
        *{margin:0;padding:0;box-sizing:border-box;} body{background:#0c0a18;}
        ::-webkit-scrollbar{width:4px;} ::-webkit-scrollbar-thumb{background:rgba(212,175,140,0.25);border-radius:2px;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:translateY(0);}}
        @keyframes flashGreen{0%{box-shadow:0 0 0 0 rgba(37,211,102,0);}40%{box-shadow:0 0 0 8px rgba(37,211,102,0.4);}100%{box-shadow:0 0 0 0 rgba(37,211,102,0);}}
        @keyframes blink{0%,100%{opacity:1;}50%{opacity:0.3;}}
        .card{animation:fadeUp 0.3s ease both;} .nb:hover{background:rgba(212,175,140,0.1)!important;color:#f5e6d3!important;}
        .act-row{transition:background 0.2s;} .flash{animation:flashGreen 2s ease;}
        .saving-dot{animation:blink 0.8s infinite;}
        select option{background:#1a1228;color:#f5e6d3;}
      `}</style>

      <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#0c0a18 0%,#130f24 60%,#0c1810 100%)",fontFamily:"'DM Sans',sans-serif",color:"#f5e6d3"}}>

        {/* HEADER */}
        <div style={{borderBottom:"1px solid rgba(212,175,140,0.1)",background:"rgba(12,10,24,0.92)",backdropFilter:"blur(20px)",position:"sticky",top:0,zIndex:100}}>
          <div style={{maxWidth:1160,margin:"0 auto",padding:"0 18px"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,padding:"13px 0 0",flexWrap:"wrap"}}>
              <div>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:21,fontWeight:600}}>💍 <em>Anjana Weds Srirag</em></div>
                <div style={{display:"flex",alignItems:"center",gap:7,marginTop:3}}>
                  <div style={{width:7,height:7,borderRadius:"50%",background:dotColor,boxShadow:`0 0 6px ${dotColor}`,flexShrink:0}} className={saving?"saving-dot":""}/>
                  <span style={{color:dotColor,fontSize:10,fontWeight:500}}>{saving?"Saving…":dotLabel}</span>
                  {syncStatus==="live"&&<span style={{color:"#444",fontSize:10}}>· syncs every 6s across all devices</span>}
                </div>
              </div>
              <div style={{marginLeft:"auto",display:"flex",gap:6,flexWrap:"wrap"}}>
                {Object.entries(EVENT_META).map(([k,e])=>{
                  const s=getStats(k);
                  return(
                    <div key={k} onClick={()=>setTab(e.tab)} style={{textAlign:"center",padding:"5px 10px",background:"rgba(255,255,255,0.04)",borderRadius:9,border:"1px solid rgba(255,255,255,0.07)",cursor:"pointer"}}>
                      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:15,color:e.color,lineHeight:1}}>{s.done}/{s.total}</div>
                      <div style={{fontSize:9,color:"#666",marginTop:1}}>{e.icon}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{display:"flex",gap:1,paddingTop:10,overflowX:"auto"}}>
              {TABS.map(t=><button key={t} className="nb" onClick={()=>setTab(t)} style={{padding:"7px 13px",borderRadius:"7px 7px 0 0",border:"none",cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap",background:tab===t?"rgba(212,175,140,0.12)":"transparent",color:tab===t?"#d4af8c":"#666",fontSize:11,fontWeight:500,borderBottom:tab===t?"2px solid #d4af8c":"2px solid transparent",transition:"all 0.2s"}}>{t}</button>)}
            </div>
          </div>
        </div>

        <div style={{maxWidth:1160,margin:"0 auto",padding:"22px 18px"}}>

          {/* DASHBOARD */}
          {tab==="Dashboard"&&(
            <div style={{display:"grid",gap:16}}>
              <div style={{background:"rgba(37,211,102,0.06)",border:"1px solid rgba(37,211,102,0.2)",borderRadius:12,padding:"14px 18px",display:"flex",alignItems:"center",gap:14,flexWrap:"wrap"}}>
                <div style={{fontSize:24}}>🔄</div>
                <div style={{flex:1}}>
                  <div style={{color:"#25D366",fontSize:13,fontWeight:600}}>Real-Time Cross-Device Sync</div>
                  <div style={{color:"#888",fontSize:11,marginTop:2}}>Tap ↻ on any activity to update status. All devices with this link see the change within 6 seconds — no refresh needed.</div>
                </div>
                <div style={{textAlign:"center"}}>
                  <div style={{width:10,height:10,borderRadius:"50%",background:dotColor,margin:"0 auto",boxShadow:`0 0 8px ${dotColor}`}}/>
                  <div style={{color:dotColor,fontSize:9,marginTop:4,fontWeight:700}}>{syncStatus.toUpperCase()}</div>
                </div>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:10}}>
                {Object.entries(EVENT_META).map(([k,e],i)=>{
                  const s=getStats(k),pct=Math.round(s.total?(s.done/s.total)*100:0);
                  return(
                    <div key={k} className="card" onClick={()=>setTab(e.tab)} style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:15,padding:16,animationDelay:`${i*0.07}s`,cursor:"pointer"}}>
                      <div style={{fontSize:24,marginBottom:6}}>{e.icon}</div>
                      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:12,color:e.color,marginBottom:6}}>{e.label}</div>
                      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:28,color:"#f5e6d3",lineHeight:1}}>{s.done}<span style={{fontSize:14,color:"#666"}}>/{s.total}</span></div>
                      <div style={{height:4,background:"rgba(255,255,255,0.07)",borderRadius:2,overflow:"hidden",marginTop:8}}>
                        <div style={{height:"100%",width:`${pct}%`,background:e.color,borderRadius:2,transition:"width 0.8s"}}/>
                      </div>
                      <div style={{fontSize:10,color:"#666",marginTop:4}}>{pct}% done</div>
                    </div>
                  );
                })}
              </div>

              <div className="card" style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:15,padding:18,animationDelay:"0.35s"}}>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:17,marginBottom:12}}>📋 Tasks Overview</div>
                <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
                  {[{label:"Done",count:tasks.filter(t=>t.status==="done").length,color:"#25D366"},{label:"Pending",count:tasks.filter(t=>t.status==="pending").length,color:"#9b8fe4"},{label:"In Progress",count:tasks.filter(t=>["almost done","90% arranged","informed"].includes(t.status)).length,color:"#f4a261"}].map(s=>(
                    <div key={s.label} style={{padding:"10px 18px",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:10,textAlign:"center"}}>
                      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:24,color:s.color}}>{s.count}</div>
                      <div style={{fontSize:10,color:"#888",marginTop:2}}>{s.label}</div>
                    </div>
                  ))}
                  <button onClick={()=>setTab("Tasks")} style={{marginLeft:"auto",padding:"8px 16px",borderRadius:10,border:"1px solid rgba(212,175,140,0.2)",background:"rgba(212,175,140,0.07)",color:"#d4af8c",fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>View All →</button>
                </div>
              </div>

              {INTERNAL_ROLES.filter(r=>r.vacancies>0).length>0&&(
                <div className="card" style={{background:"rgba(255,80,80,0.05)",border:"1px solid rgba(255,80,80,0.2)",borderRadius:15,padding:18,animationDelay:"0.42s"}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:17,color:"#ff8080",marginBottom:12}}>⚠️ Open Vacancies</div>
                  <div style={{display:"flex",flexDirection:"column",gap:7}}>
                    {INTERNAL_ROLES.filter(r=>r.vacancies>0).map(r=>(
                      <div key={r.id} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 12px",background:"rgba(255,255,255,0.03)",borderRadius:10}}>
                        <span style={{fontSize:18}}>{r.icon}</span>
                        <div style={{flex:1}}><div style={{fontSize:13,color:"#f5e6d3"}}>{r.role}</div><div style={{fontSize:11,color:"#888"}}>{r.date}</div></div>
                        <span style={{background:"rgba(255,80,80,0.18)",color:"#ff8080",fontSize:11,padding:"3px 10px",borderRadius:10,whiteSpace:"nowrap"}}>{r.vacancies} open</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="card" style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:15,padding:18,animationDelay:"0.48s"}}>
                <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:17,marginBottom:12}}>📱 Quick WhatsApp — Vendors</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(195px,1fr))",gap:7}}>
                  {VENDORS.map(v=>(
                    <div key={v.id} style={{display:"flex",alignItems:"center",gap:9,padding:"9px 12px",background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:10}}>
                      <span style={{fontSize:16}}>{v.icon}</span>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:12,color:"#f5e6d3",fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{v.spoc}</div>
                        <div style={{fontSize:10,color:"#888",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{v.name}</div>
                      </div>
                      <button onClick={()=>setWa({name:v.spoc,phone:v.phone,activity:null})} style={{padding:"4px 9px",borderRadius:7,border:"none",cursor:"pointer",background:"rgba(37,211,102,0.12)",color:"#25D366",fontSize:11,fontFamily:"inherit",flexShrink:0}}>💬</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ACTIVITY TABS */}
          {ACT_TABS.map(t=>{
            if(tab!==t)return null;
            const key=TAB_KEY[t],meta=Object.values(EVENT_META).find(e=>e.tab===t);
            return(
              <div key={t}>
                <div style={{marginBottom:16}}>
                  <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:21,color:meta.color}}>{meta.icon} {t}</div>
                  <div style={{color:"#888",fontSize:12,marginTop:2}}>{meta.date} · tap ↻ to cycle status · syncs to all devices in ~6s</div>
                </div>
                <ActivityList list={acts[key]} onWA={openWA} onToggle={id=>toggle(key,id)} flashIds={flashIds}/>
              </div>
            );
          })}

          {/* TASKS */}
          {tab==="Tasks"&&(
            <div>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:21,marginBottom:4}}>📋 Task Checklist</div>
              <div style={{color:"#888",fontSize:12,marginBottom:16}}>Tick a task to mark it done — syncs to all devices instantly</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {tasks.map((t,i)=>{
                  const sm=STATUS_META[t.status]||STATUS_META["pending"];
                  return(
                    <div key={t.id} className={`card${flashIds.has(t.id)?" flash":""}`} style={{background:"rgba(255,255,255,0.025)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:13,padding:"13px 15px",borderLeft:`3px solid ${sm.color}`,animationDelay:`${i*0.04}s`,opacity:t.status==="done"?0.6:1,transition:"opacity 0.3s"}}>
                      <div style={{display:"flex",alignItems:"flex-start",gap:11}}>
                        <input type="checkbox" checked={t.status==="done"} onChange={()=>toggleTask(t.id)} style={{marginTop:2,accentColor:"#d4af8c",width:16,height:16,flexShrink:0,cursor:"pointer"}}/>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,color:t.status==="done"?"#555":"#f5e6d3",textDecoration:t.status==="done"?"line-through":"none",lineHeight:1.5}}>{t.task}</div>
                          <div style={{display:"flex",gap:10,alignItems:"center",marginTop:5,flexWrap:"wrap"}}>
                            <span style={{fontSize:11,color:"#d4af8c"}}>👤 {t.owner}</span>
                            <span style={{fontSize:11,color:"#888"}}>📅 {t.deadline}</span>
                          </div>
                        </div>
                        <span style={{fontSize:10,padding:"3px 9px",borderRadius:10,background:sm.bg,color:sm.color,whiteSpace:"nowrap",flexShrink:0,fontWeight:600}}>{sm.label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ROLES */}
          {tab==="Roles"&&(
            <div>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:21,marginBottom:4}}>🎭 Internal Roles & Assignments</div>
              <div style={{color:"#888",fontSize:12,marginBottom:16}}>All volunteer roles — Sunday 24 May 2026</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(290px,1fr))",gap:10}}>
                {INTERNAL_ROLES.map((r,i)=>(
                  <div key={r.id} className="card" style={{background:"rgba(255,255,255,0.03)",border:`1px solid ${r.vacancies>0?"rgba(255,80,80,0.2)":"rgba(255,255,255,0.07)"}`,borderRadius:15,padding:16,animationDelay:`${i*0.05}s`}}>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                      <span style={{fontSize:22}}>{r.icon}</span>
                      <div style={{flex:1}}><div style={{fontSize:13,color:"#f5e6d3",fontWeight:500}}>{r.role}</div><div style={{fontSize:10,color:"#888"}}>{r.date}</div></div>
                      <span style={{fontSize:10,padding:"3px 9px",borderRadius:10,background:r.vacancies>0?"rgba(255,80,80,0.15)":"rgba(37,211,102,0.12)",color:r.vacancies>0?"#ff8080":"#25D366",whiteSpace:"nowrap"}}>{r.vacancies>0?`${r.vacancies} open`:"✓ Filled"}</span>
                    </div>
                    <div style={{fontSize:11,color:"#777",lineHeight:1.55,marginBottom:8}}>{r.desc}</div>
                    <div style={{fontSize:12,color:"#d4af8c"}}>👥 {r.people}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VENDORS */}
          {tab==="Vendors"&&(
            <div>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:21,marginBottom:4}}>🔧 Vendors & Contacts</div>
              <div style={{color:"#888",fontSize:12,marginBottom:16}}>All external vendors with direct WhatsApp access</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(230px,1fr))",gap:10}}>
                {VENDORS.map((v,i)=>(
                  <div key={v.id} className="card" style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:15,padding:16,animationDelay:`${i*0.06}s`}}>
                    <div style={{fontSize:26,marginBottom:8}}>{v.icon}</div>
                    <div style={{fontSize:14,color:"#f5e6d3",fontWeight:500,marginBottom:2}}>{v.name}</div>
                    <div style={{fontSize:12,color:"#888",marginBottom:3}}>SPOC: {v.spoc}</div>
                    <div style={{fontSize:13,color:"#d4af8c",marginBottom:12}}>📞 +{v.phone}</div>
                    <button onClick={()=>setWa({name:v.spoc,phone:v.phone,activity:null})} style={{width:"100%",padding:"9px",borderRadius:9,border:"none",cursor:"pointer",background:"linear-gradient(135deg,#25D366,#128C7E)",color:"#fff",fontSize:12,fontWeight:500,fontFamily:"inherit"}}>💬 WhatsApp {v.spoc}</button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {wa&&<WAModal name={wa.name} phone={wa.phone} activity={wa.activity} onClose={()=>setWa(null)}/>}
    </>
  );
}
