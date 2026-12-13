import { localDate } from "../lib/pipeline.js";

export function createBaseState() {
  return {
    leads: [],
    settings: {
      users: [],
      picklists: {
        statuses: ["New", "Contacted", "Qualified", "Proposal sent", "Follow-Up", "Converted", "Unqualified"],
        sources: ["Website enquiry", "Referral", "LinkedIn", "Email outreach", "Social media", "Other"],
        services: ["New website", "Website redesign", "Landing page", "E-commerce", "Maintenance", "Other"],
        interestFields: [], qualifications: [],
      },
    },
    ui: { theme: "light" },
    meta: { version: 1 },
  };
}

export function seedState() {
  const state = createBaseState();
  const now = new Date().toISOString();
  const dateFromToday = (delta) => {const d=new Date();d.setDate(d.getDate()+delta);return localDate(d);};
  const owners = ["Avery Parker", "Jordan Lee", "Morgan Patel"];
  state.settings.users = owners.map((name,i)=>({id:"demo-owner-"+i,name,active:true}));
  state.leads = [
    ["Fern & Field Studio","Avery Bennett","Website redesign","Proposal sent","Referral",0,"Review the three-page redesign proposal."],
    ["Northline Coffee","Riley Shah","E-commerce","Follow-Up","Website enquiry",-1,"Ask for the current menu and delivery zones."],
    ["Juniper Dental","Casey Rao","Landing page","Qualified","LinkedIn",2,"Confirm the booking platform and launch date."],
    ["Harbor Fitness","Taylor Ellis","New website","Contacted","Email outreach",3,"Send two examples of booking-focused websites."],
    ["Cedar House Interiors","Jamie Lin","Website redesign","New","Social media",null,"Needs a site that shows recent interiors projects."],
    ["Fieldnote Travel","Robin Chen","Maintenance","Converted","Referral",null,"Monthly content updates and page maintenance."],
    ["Blue Finch Bakery","Skyler Ross","E-commerce","New","Website enquiry",null,"Small catalogue with local delivery."],
    ["Arbor Lighting","Drew Shah","New website","Unqualified","LinkedIn",null,"Project budget does not match scope."],
    ["Westward Pilates","Quinn Das","Landing page","Proposal sent","Website enquiry",5,"Follow up after the team reviews the draft."],
    ["Morrow Accounting","Cameron Reed","Maintenance","Qualified","Referral",null,"Check proposed scope for recurring updates."],
    ["Pineworks Furniture","Alex Patel","E-commerce","Follow-Up","Social media",null,"Schedule a quick discovery call."],
    ["Studio Everwell","Sam Brooks","New website","Converted","Referral",null,"Website delivered and handover completed."],
  ].map(([company,name,service,status,source,delta,notes],i)=>({
    id:crypto.randomUUID(),company,name,service,status,source,notes,
    email:`contact${i+1}@example.com`,assignedTo:owners[i%owners.length],nextFollowUp:delta===null?"":dateFromToday(delta),
    createdAt:now,updatedAt:now,
  }));
  return state;
}

export function migrateIfNeeded(state) {
  return state;
}
