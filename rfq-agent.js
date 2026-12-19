(function(root) {
  "use strict";

  const REQUIRED = ["company", "product", "spec", "qty", "unit", "needBy", "delivery"];
  const MONTHS = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];

  function validDate(year, month, day) {
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return "";
    return String(year).padStart(4,"0")+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
  }

  function parseDate(text) {
    if (!text) return "";
    const iso = String(text).match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
    if (iso) return validDate(Number(iso[1]),Number(iso[2]),Number(iso[3]));
    const numeric = String(text).match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2})\b/);
    if (numeric) return validDate(Number(numeric[3]),Number(numeric[2]),Number(numeric[1]));
    const named = String(text).match(/\b(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(20\d{2})\b/i);
    if (named) return validDate(Number(named[3]),MONTHS.indexOf(named[2].slice(0,3).toLowerCase())+1,Number(named[1]));
    return "";
  }

  function normaliseUnit(value) {
    const u=String(value||"").trim().toLowerCase();
    if (/^(nos?|pcs?|pieces?|units?)$/.test(u)) return "Nos";
    if (/^(kg|kgs?|kilograms?)$/.test(u)) return "Kg";
    if (/^(mt|tonnes?|metric tonnes?)$/.test(u)) return "MT";
    if (/^(m|meters?|metres?)$/.test(u)) return "Meter";
    if (/^(litres?|liters?)$/.test(u)) return "Litre";
    if (/^sets?$/.test(u)) return "Set";
    if (/^boxes?$/.test(u)) return "Box";
    if (/^lots?$/.test(u)) return "Lot";
    return value ? String(value).trim() : "";
  }

  function extractRfq(text, products) {
    const raw=String(text||"").slice(0,12000);
    const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const readLabel=(names)=>{
      const rx=new RegExp("^(?:"+names+")\\s*[:=-]\\s*(.+)$","i");
      const line=lines.find(x=>rx.test(x));
      return line?line.replace(rx,"$1").trim():"";
    };
    const company=readLabel("buyer|company|customer|organisation|organization|supplier name");
    const contact=readLabel("contact|contact person|attn|attention");
    const email=(raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0]||"";
    let product=readLabel("product|item|material|part|description");
    let spec=readLabel("spec|specification|grade|standard");
    const qtyText=readLabel("qty|quantity|order quantity");
    const unitText=readLabel("unit|uom");
    let qty="";
    let unit=normaliseUnit(unitText);
    const qtyMatch=(qtyText||raw).match(/\b(\d[\d,]*(?:\.\d+)?)\s*(nos?|pcs?|pieces?|units?|kg|kgs?|kilograms?|mt|tonnes?|meters?|metres?|m|litres?|liters?|sets?|boxes?|lots?)\b/i);
    if(qtyMatch) {
      qty=Number(qtyMatch[1].replace(/,/g,""));
      unit=normaliseUnit(qtyMatch[2]);
    } else {
      const numeric=(qtyText||"").match(/\b\d[\d,]*(?:\.\d+)?\b/);
      if(numeric)qty=Number(numeric[0].replace(/,/g,""));
    }
    const dateText=readLabel("required by|need by|delivery date|due date|deadline");
    const needBy=parseDate(dateText||raw);
    const delivery=readLabel("deliver to|delivery location|ship to|destination|delivery address");
    const catalog=Array.isArray(products)?products:[];
    const catalogText=(product||raw).toLowerCase();
    const matches=catalog.filter(p=>{
      const name=String(p.name||"").trim().toLowerCase();
      const sku=String(p.sku||"").trim().toLowerCase();
      return (name&&catalogText.includes(name))||(sku&&catalogText.includes(sku));
    });
    const match=matches.length===1?matches[0]:null;
    if(match) {
      product=match.name;
      if(!spec)spec=match.spec||"";
      if(!unit)unit=match.unit||"";
    }
    const parsed={
      company,contact,email,product,spec,qty,unit:unit||"Nos",needBy,delivery,
      followUpDate:"",
      notes:"Captured by RFQ Intake Agent. Verify all fields against the original customer request.",
      status:"New"
    };
    const missing=REQUIRED.filter(key=>!String(parsed[key]??"").trim());
    return {
      parsed,
      missing,
      match:match?{name:match.name,sku:match.sku,unit:match.unit,price:match.price,gst:match.gst}:null,
      ambiguous:matches.length>1,
      sourceLength:raw.length
    };
  }

  const api={extractRfq,parseDate};
  if (typeof module!=="undefined" && module.exports) module.exports=api;
  else root.RFQAgent=api;
})(typeof globalThis!=="undefined"?globalThis:this);
