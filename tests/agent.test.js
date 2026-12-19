const assert = require("node:assert/strict");
const { extractRfq, parseDate } = require("../rfq-agent.js");

const catalogue = [
  {id:"p1",name:"Mild Steel Hex Bolt",sku:"MS-HB-08",spec:"M8 x 40 mm",unit:"Nos",price:12.5,gst:18},
  {id:"p2",name:"Industrial Bearing",sku:"IB-6204",spec:"6204-2RS",unit:"Nos",price:185,gst:18}
];

const email = [
  "Buyer: Apex Engineering Works",
  "Contact: Rohit Sharma",
  "Email: purchase@example.com",
  "Product: Mild Steel Hex Bolt",
  "Specification: M8 x 40 mm zinc plated",
  "Quantity: 2,500 Nos",
  "Required by: 15 Jan 2027",
  "Delivery location: Pune, Maharashtra"
].join("\n");

const result=extractRfq(email,catalogue);
assert.equal(result.parsed.company,"Apex Engineering Works");
assert.equal(result.parsed.contact,"Rohit Sharma");
assert.equal(result.parsed.email,"purchase@example.com");
assert.equal(result.parsed.product,"Mild Steel Hex Bolt");
assert.equal(result.parsed.qty,2500);
assert.equal(result.parsed.unit,"Nos");
assert.equal(result.parsed.needBy,"2027-01-15");
assert.equal(result.parsed.delivery,"Pune, Maharashtra");
assert.deepEqual(result.missing,[]);
assert.equal(result.match.price,12.5,"only the saved catalogue price is returned");

const unknown=extractRfq("Buyer: Example\nProduct: Unknown Alloy\nQuantity: 500 Kg",catalogue);
assert.equal(unknown.match,null,"unknown products never receive an invented price");
assert.ok(unknown.missing.includes("spec"));
assert.ok(unknown.missing.includes("delivery"));

const ambiguous=extractRfq("Please quote Mild Steel Hex Bolt and Industrial Bearing",catalogue);
assert.equal(ambiguous.match,null,"multiple products must not select a price");
assert.equal(ambiguous.ambiguous,true);

assert.equal(parseDate("31/12/2027"),"2027-12-31");
assert.equal(parseDate("2027-02-29"),"","invalid calendar dates are rejected");
assert.equal(parseDate("31/02/2027"),"","invalid numeric dates are rejected");
assert.equal(parseDate("Delivery is 6 Mar 2027"),"2027-03-06");

const oversized=extractRfq("x".repeat(13000),catalogue);
assert.equal(oversized.sourceLength,12000,"RFQ input is bounded before parsing");

console.log("RFQ agent unit tests passed.");
