import { Zap, Wrench, Camera, Flame, Droplet, Wind, Cable, GitFork, Ruler, Factory } from "lucide-react";

export const SERVICES = [
  { slug: "electrical-services", icon: Zap, title: "All Electrical Services", desc: "End-to-end electrical contracting for industrial, commercial and infrastructure projects — panels, wiring, earthing, lighting." },
  { slug: "mepf-projects", icon: Wrench, title: "MEPF Projects", desc: "Integrated Mechanical, Electrical, Plumbing and Fire-fighting solutions for large developments." },
  { slug: "cctv-installation", icon: Camera, title: "CCTV Installation", desc: "IP & analog surveillance systems for factories, campuses, warehouses and public infrastructure." },
  { slug: "fire-fighting", icon: Flame, title: "Fire Hydrant & Fire-Fighting", desc: "Wet risers, hydrant lines, sprinklers, fire alarms, extinguisher systems — designed to code." },
  { slug: "plumbing-services", icon: Droplet, title: "Plumbing Services", desc: "Complete water supply, drainage, STP/WTP and sanitary systems for commercial builds." },
  { slug: "hvac-services", icon: Wind, title: "HVAC Services", desc: "Ductable AC, VRF, AHU, chilled water systems, duct fabrication and commissioning." },
  { slug: "cable-laying", icon: Cable, title: "Cable Laying", desc: "LT / HT cable laying including trenching, ducting, glanding, termination and testing." },
  { slug: "cable-trays", icon: GitFork, title: "Cable Trays", desc: "Galvanized perforated / ladder tray systems for organised power and control cable routing." },
  { slug: "ms-conduit", icon: Ruler, title: "MS Conduit Installation", desc: "MS / GI conduit systems for concealed and surface wiring in industrial environments." },
  { slug: "industrial-wiring", icon: Factory, title: "Industrial / Commercial Wiring", desc: "Large-scale project wiring — stadiums, metros, airports, campuses, factories, IT parks." },
];

export const COMPANY = {
  name: "PrimeVolt Electricals",
  address: "Shivam Arcade, 208, Naroda - Dehgam Rd, Hanspura, Vasant Vihar 2, Nava Naroda, Ahmedabad, Gujarat 382330",
  email: "primevoltelectricals26@gmail.com",
  phones: [
    { name: "Ghanshyam Prajapati", number: "+91 9978916093", raw: "919978916093" },
    { name: "Ajay Rajput", number: "+91 8866248336", raw: "918866248336" },
  ],
  hours: "Mon – Sat, 9:00 AM – 7:00 PM",
  mapEmbed: "https://www.google.com/maps?q=Shivam+Arcade+Naroda+Dehgam+Rd+Vasant+Vihar+2+Nava+Naroda+Ahmedabad+382330&output=embed",
};
