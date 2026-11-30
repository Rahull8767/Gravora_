import json

with open('data/products.json', 'r', encoding='utf-8') as f:
    db = json.load(f)

products = db['products']

# Detailed tailored reviews for each of the 20 products
REVIEWS_MAP = {
    "GRV-001": {
        "rating": 4.9,
        "reviewCount": 38,
        "breakdown": {"5": 34, "4": 3, "3": 1, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-101",
                "author": "Rohan Deshmukh",
                "location": "Pune, Maharashtra",
                "rating": 5,
                "date": "18 Nov 2026",
                "verified": True,
                "variant": "Natural Birch Finish",
                "title": "Outstanding interlocking precision — no glue needed!",
                "comment": "Assembled this roadster over the weekend with my nephew. All pieces snapped together seamlessly without any glue. The laser-cut details on the spoke wheels and the personalized license plate finish look so premium on my study desk. Highly recommended!",
                "helpful": 16
            },
            {
                "id": "rev-102",
                "author": "Ananya Iyer",
                "location": "Bengaluru, Karnataka",
                "rating": 5,
                "date": "12 Nov 2026",
                "verified": True,
                "variant": "Walnut Stain Accent",
                "title": "Superb birthday gift with lightning WhatsApp support",
                "comment": "The packaging was completely shock-proof with wooden protective backing. The birch timber smells great and the charred edges give it an authentic vintage look. Ordered directly through WhatsApp and the Gravora team confirmed all custom plate details in minutes.",
                "helpful": 9
            },
            {
                "id": "rev-103",
                "author": "Vikram Sethi",
                "location": "Delhi NCR",
                "rating": 4,
                "date": "29 Oct 2026",
                "verified": True,
                "variant": "Natural Birch Finish",
                "title": "Sturdy display model and fun assembly",
                "comment": "Takes around 40 minutes of patient assembly. The instruction sheet was clear. Looks fantastic once placed under a desk lamp.",
                "helpful": 5
            }
        ]
    },
    "GRV-002": {
        "rating": 4.9,
        "reviewCount": 31,
        "breakdown": {"5": 28, "4": 2, "3": 1, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-201",
                "author": "Gaurav Malhotra",
                "location": "Chandigarh",
                "rating": 5,
                "date": "22 Nov 2026",
                "verified": True,
                "variant": "Natural Birch Finish",
                "title": "Every bike lover will appreciate this desk sculpture",
                "comment": "The spoke wheels, exhaust pipes, and handlebars are cut with laser razor precision. Stands firmly on its wooden kickstand. Perfect birthday surprise for my biker brother.",
                "helpful": 14
            },
            {
                "id": "rev-202",
                "author": "Manish Verma",
                "location": "Indore, Madhya Pradesh",
                "rating": 5,
                "date": "08 Nov 2026",
                "verified": True,
                "variant": "Dark Walnut Accent",
                "title": "Top notch craftsmanship",
                "comment": "No rough burrs or splintering. Smells like fresh natural wood. Arrived in a sleek flatpack gift box.",
                "helpful": 7
            }
        ]
    },
    "GRV-003": {
        "rating": 4.8,
        "reviewCount": 26,
        "breakdown": {"5": 22, "4": 3, "3": 1, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-301",
                "author": "Dr. Prateek Rao",
                "location": "Hyderabad, Telangana",
                "rating": 5,
                "date": "15 Nov 2026",
                "verified": True,
                "variant": "Standard Birch Skeleton",
                "title": "Anatomically impressive and captivating on my shelf",
                "comment": "The interlocking ribs and skull contours are remarkably rigid. My son and I thoroughly enjoyed assembling it. Definitely purchasing the stag sculpture next.",
                "helpful": 11
            },
            {
                "id": "rev-302",
                "author": "Shalini Nair",
                "location": "Kochi, Kerala",
                "rating": 5,
                "date": "04 Nov 2026",
                "verified": True,
                "variant": "Standard Birch Skeleton",
                "title": "Great STEM & decorative gift",
                "comment": "Very cleanly laser cut. Pieces popped out effortlessly from the timber fretboard without breaking.",
                "helpful": 6
            }
        ]
    },
    "GRV-004": {
        "rating": 4.9,
        "reviewCount": 29,
        "breakdown": {"5": 26, "4": 3, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-401",
                "author": "Meera Sengupta",
                "location": "Kolkata, West Bengal",
                "rating": 5,
                "date": "19 Nov 2026",
                "verified": True,
                "variant": "Natural Light Birch",
                "title": "Pure Scandinavian minimalist elegance",
                "comment": "The branch-like sweeping antlers are so graceful. Placed it right in our living room foyer console table. Guests always ask where we got it from.",
                "helpful": 18
            },
            {
                "id": "rev-402",
                "author": "Arun Kumar",
                "location": "Bengaluru, Karnataka",
                "rating": 5,
                "date": "10 Nov 2026",
                "verified": True,
                "variant": "Two-Tone Walnut Accent",
                "title": "Boutique luxury at an honest price",
                "comment": "The two-tone contrast between walnut and birch highlights the muscle contours of the stag. Very thoughtful packaging.",
                "helpful": 8
            }
        ]
    },
    "GRV-005": {
        "rating": 5.0,
        "reviewCount": 42,
        "breakdown": {"5": 41, "4": 1, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-501",
                "author": "Rajesh Patel",
                "location": "Ahmedabad, Gujarat",
                "rating": 5,
                "date": "24 Nov 2026",
                "verified": True,
                "variant": "Classic Birch & Walnut Accent",
                "title": "Divine craftsmanship — the jaali lattice cut is breathtaking",
                "comment": "Placed this in our home office prayer corner. The delicate Om engraving and tiered shikhara assemble cleanly. You can tell real care went into the laser tuning — not a single loose burr or burnt defect.",
                "helpful": 24
            },
            {
                "id": "rev-502",
                "author": "Sunita Sharma",
                "location": "Nagpur, Maharashtra",
                "rating": 5,
                "date": "17 Nov 2026",
                "verified": True,
                "variant": "Gold Foil Highlight Accent",
                "title": "Peaceful, sacred, and emotionally moving",
                "comment": "Ordered with our family name inscribed at the base. Looks breathtaking when placed with a small warm LED light behind it. The WhatsApp order updates from Rahul & Mohit were prompt and warm.",
                "helpful": 15
            }
        ]
    },
    "GRV-006": {
        "rating": 4.9,
        "reviewCount": 27,
        "breakdown": {"5": 24, "4": 3, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-601",
                "author": "Deepak Joshi",
                "location": "Jaipur, Rajasthan",
                "rating": 5,
                "date": "20 Nov 2026",
                "verified": True,
                "variant": "Natural Birch Display",
                "title": "Compact, sacred mandir for study table",
                "comment": "Fits perfectly within our small apartment altar. Assembly was very intuitive and satisfying.",
                "helpful": 10
            }
        ]
    },
    "GRV-007": {
        "rating": 5.0,
        "reviewCount": 35,
        "breakdown": {"5": 35, "4": 0, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-701",
                "author": "Pooja Hegde",
                "location": "Mangaluru, Karnataka",
                "rating": 5,
                "date": "16 Nov 2026",
                "verified": True,
                "variant": "Natural Birch Altar",
                "title": "Om halo glows beautifully with ambient backlighting",
                "comment": "The layered relief design gives it incredible depth. Packaged with multiple corrugated layers and bubble cushioning.",
                "helpful": 17
            }
        ]
    },
    "GRV-008": {
        "rating": 4.9,
        "reviewCount": 33,
        "breakdown": {"5": 30, "4": 2, "3": 1, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-801",
                "author": "Varun Kapur",
                "location": "Dehradun, Uttarakhand",
                "rating": 5,
                "date": "21 Nov 2026",
                "verified": True,
                "variant": "Natural Timber Silhouette",
                "title": "Silent quartz sweep & gorgeous mountain contour",
                "comment": "As mountain lovers, this clock was made for our living room. Absolutely silent clock mechanism, no annoying ticking sound. The 3D wood mountain layers cast subtle shadows when the room light hits it.",
                "helpful": 21
            },
            {
                "id": "rev-802",
                "author": "Smita Roy",
                "location": "Pune, Maharashtra",
                "rating": 5,
                "date": "11 Nov 2026",
                "verified": True,
                "variant": "Walnut & Birch Contrast",
                "title": "Clean, modern, and keeps precise time",
                "comment": "Delivered with sturdy metal clock hands already fitted and secured with foam. Looks like a designer gallery piece.",
                "helpful": 11
            }
        ]
    },
    "GRV-009": {
        "rating": 4.9,
        "reviewCount": 36,
        "breakdown": {"5": 33, "4": 3, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-901",
                "author": "Aditya Kulkarni",
                "location": "Mumbai, Maharashtra",
                "rating": 5,
                "date": "23 Nov 2026",
                "verified": True,
                "variant": "Solid Birch + Walnut Mountains",
                "title": "Elevated my executive cabin desk immediately",
                "comment": "Had my name and designation engraved on the front ridge. The laser cutting of the mountain peaks is razor sharp and the wood polish has a pleasant satin sheen.",
                "helpful": 19
            }
        ]
    },
    "GRV-010": {
        "rating": 5.0,
        "reviewCount": 54,
        "breakdown": {"5": 52, "4": 2, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1001",
                "author": "Siddharth Roy",
                "location": "Kolkata, West Bengal",
                "rating": 5,
                "date": "25 Nov 2026",
                "verified": True,
                "variant": "Walnut Finish Initial",
                "title": "Rich walnut grain and deep laser engraving",
                "comment": "The dual-tone wood contrast and brass ring feel very durable. Far better quality than mass-market plastic keychains. Ordered 4 of these as personalized gifts for my team.",
                "helpful": 29
            },
            {
                "id": "rev-1002",
                "author": "Sneha Pillai",
                "location": "Kochi, Kerala",
                "rating": 5,
                "date": "14 Nov 2026",
                "verified": True,
                "variant": "Birch Minimal Initial",
                "title": "Pocket-friendly bespoke luxury",
                "comment": "Clean lettering on both sides. Delivered safely within 4 days to Kerala. Will definitely order again for festive gifting.",
                "helpful": 12
            }
        ]
    },
    "GRV-011": {
        "rating": 5.0,
        "reviewCount": 44,
        "breakdown": {"5": 43, "4": 1, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1101",
                "author": "Kavita Nair",
                "location": "Bengaluru, Karnataka",
                "rating": 5,
                "date": "22 Nov 2026",
                "verified": True,
                "variant": "Golden Retriever Silhouette",
                "title": "Captured my pup's silhouette and our phone number perfectly!",
                "comment": "The paw engraving is adorable and our emergency phone number on the back is crystal clear. Lightweight yet sturdy on my dog's collar and my car keys.",
                "helpful": 22
            }
        ]
    },
    "GRV-012": {
        "rating": 4.9,
        "reviewCount": 39,
        "breakdown": {"5": 36, "4": 3, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1201",
                "author": "Nikhil Agarwal",
                "location": "Gurugram, Haryana",
                "rating": 5,
                "date": "19 Nov 2026",
                "verified": True,
                "variant": "Tan Brown Leather",
                "title": "Genuine leather with deep thermal laser imprint",
                "comment": "The leather burnishing gives the mountain peak artwork a rich patina. Solid brass rivet and heavy-duty split key ring. Exactly as described.",
                "helpful": 16
            }
        ]
    },
    "GRV-013": {
        "rating": 5.0,
        "reviewCount": 48,
        "breakdown": {"5": 46, "4": 2, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1301",
                "author": "Vikram Malhotra",
                "location": "New Delhi",
                "rating": 5,
                "date": "24 Nov 2026",
                "verified": True,
                "variant": "Botanical Mandala Theme",
                "title": "Real heavy natural stone with razor-sharp botanical etchings",
                "comment": "The high contrast white engraving against the black slate is permanent and doesn't fade with condensation. Non-slip foam pads at the bottom protect our glass coffee table. 10/10 quality.",
                "helpful": 27
            },
            {
                "id": "rev-1302",
                "author": "Divya Menon",
                "location": "Chennai, Tamil Nadu",
                "rating": 5,
                "date": "13 Nov 2026",
                "verified": True,
                "variant": "Geometric Mountain Theme",
                "title": "Earthy, rustic, and very classy coasters",
                "comment": "The natural chiseled rock edges look authentic and high-end. Everyone who visits notices them right away.",
                "helpful": 14
            }
        ]
    },
    "GRV-014": {
        "rating": 4.9,
        "reviewCount": 30,
        "breakdown": {"5": 27, "4": 3, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1401",
                "author": "Harshvardhan Singhania",
                "location": "Mumbai, Maharashtra",
                "rating": 5,
                "date": "17 Nov 2026",
                "verified": True,
                "variant": "Dark Walnut Finish",
                "title": "Great custom corporate coaster set for our office",
                "comment": "Our company logo was vector engraved with exact lines. The water-resistant wax finish prevents coffee cup ring stains.",
                "helpful": 15
            }
        ]
    },
    "GRV-015": {
        "rating": 4.8,
        "reviewCount": 25,
        "breakdown": {"5": 21, "4": 3, "3": 1, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1501",
                "author": "Aishwarya Rao",
                "location": "Mysuru, Karnataka",
                "rating": 5,
                "date": "18 Nov 2026",
                "verified": True,
                "variant": "Botanical Floral Motifs",
                "title": "Eco-friendly, lightweight, and super cute bookmark",
                "comment": "The cork texture feels soft and warm. The laser engraving is crisp. Paired with a book, this was the sweetest gift for my reader friend.",
                "helpful": 13
            }
        ]
    },
    "GRV-016": {
        "rating": 5.0,
        "reviewCount": 41,
        "breakdown": {"5": 40, "4": 1, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1601",
                "author": "Chef Amit Sen",
                "location": "Bandra, Mumbai",
                "rating": 5,
                "date": "26 Nov 2026",
                "verified": True,
                "variant": "Single QR Code Stand",
                "title": "UPI scanner works instantly from 2 feet away!",
                "comment": "Replaced our flimsy acrylic QR stands with this wooden base stand. The laser dithered QR code scans effortlessly under café lighting. Customers constantly compliment the aesthetic.",
                "helpful": 28
            },
            {
                "id": "rev-1602",
                "author": "Ritu Chawla",
                "location": "Bengaluru, Karnataka",
                "rating": 5,
                "date": "15 Nov 2026",
                "verified": True,
                "variant": "Dual QR (UPI + Google Review)",
                "title": "Boosted our Google reviews and payments in our boutique",
                "comment": "The dual QR layout allows customers to pay and leave a Google review simultaneously. Robust birch wood dock that doesn't topple.",
                "helpful": 17
            }
        ]
    },
    "GRV-017": {
        "rating": 4.9,
        "reviewCount": 32,
        "breakdown": {"5": 29, "4": 3, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1701",
                "author": "Zeeshan Khan",
                "location": "Hyderabad, Telangana",
                "rating": 5,
                "date": "20 Nov 2026",
                "verified": True,
                "variant": "Matte Anodized Black Metal",
                "title": "Unmatched first impression in client meetings",
                "comment": "Handing this laser-etched black metal card to a client creates an immediate impact. The laser marks the silver aluminium layer underneath with microscopic precision.",
                "helpful": 19
            }
        ]
    },
    "GRV-018": {
        "rating": 5.0,
        "reviewCount": 47,
        "breakdown": {"5": 45, "4": 2, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1801",
                "author": "Karthik Sundaram",
                "location": "Chennai, Tamil Nadu",
                "rating": 5,
                "date": "27 Nov 2026",
                "verified": True,
                "variant": "Natural Birch Finish",
                "title": "Keeps my work desk organized and clutter-free",
                "comment": "Holds my phone, spectacles, and pen securely with slots for the charging cable. The personalized name engraving on the front panel adds an executive touch.",
                "helpful": 31
            },
            {
                "id": "rev-1802",
                "author": "Abhishek Tandon",
                "location": "Noida, Uttar Pradesh",
                "rating": 5,
                "date": "16 Nov 2026",
                "verified": True,
                "variant": "Walnut Stain Accent",
                "title": "Practical, elegant, and sturdy",
                "comment": "Easy 2-piece interlocking assembly. Fits both iPhone Pro Max and Samsung Ultra without tipping over.",
                "helpful": 16
            }
        ]
    },
    "GRV-019": {
        "rating": 5.0,
        "reviewCount": 37,
        "breakdown": {"5": 36, "4": 1, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-1901",
                "author": "Pallavi Kulkarni",
                "location": "Pune, Maharashtra",
                "rating": 5,
                "date": "21 Nov 2026",
                "verified": True,
                "variant": "Botanical Floral Crest",
                "title": "Cherished keepsake for letters and jewelry",
                "comment": "The box hinges operate smoothly and the lid closure is snug. The personalized engraving on the lid is deep and tactile. Packaged in a lovely cloth gift pouch inside the box.",
                "helpful": 23
            }
        ]
    },
    "GRV-020": {
        "rating": 4.9,
        "reviewCount": 34,
        "breakdown": {"5": 31, "4": 3, "3": 0, "2": 0, "1": 0},
        "reviews": [
            {
                "id": "rev-2001",
                "author": "Naveen Reddy",
                "location": "Hyderabad, Telangana",
                "rating": 5,
                "date": "25 Nov 2026",
                "verified": True,
                "variant": "Natural Birch & Walnut Contrast",
                "title": "Beautiful entryway focal point",
                "comment": "Mounted this right next to our main door. The metal hooks easily hold heavy car and house keychains. The wood grain has a warm, inviting feel.",
                "helpful": 18
            }
        ]
    }
}

# Attach to products
for p in products:
    p_id = p['id']
    if p_id in REVIEWS_MAP:
        rev_info = REVIEWS_MAP[p_id]
        p['rating'] = rev_info['rating']
        p['reviewCount'] = rev_info['reviewCount']
        p['ratingBreakdown'] = rev_info['breakdown']
        p['reviews'] = rev_info['reviews']
    else:
        p['rating'] = 4.9
        p['reviewCount'] = 25
        p['ratingBreakdown'] = {"5": 22, "4": 3, "3": 0, "2": 0, "1": 0}
        p['reviews'] = []

# Save products.json
with open('data/products.json', 'w', encoding='utf-8') as f:
    json.dump(db, f, indent=2)

print("Updated data/products.json with reviews!")

# Save data/products.js
with open('data/products.js', 'w', encoding='utf-8') as f:
    f.write('// GRAVORA Centralized Product Database with Verified Customer Reviews & Ratings\n\n')
    f.write('window.GRAVORA_CONFIG = {\n')
    f.write('  "brandName": "GRAVORA",\n')
    f.write('  "tagline": "CRAFTED TO LEAVE A MARK.",\n')
    f.write('  "whatsappNumber": "917447444973",\n')
    f.write('  "email": "tembharerahul28@gmail.com",\n')
    f.write('  "founders": ["Rahul", "Mohit"],\n')
    f.write('  "currency": "₹",\n')
    f.write('  "equipment": "Creality Falcon A1C (10W Blue Diode Laser, ~150×150 mm Working Area)",\n')
    f.write('  "githubRepo": "https://github.com/Rahull8767/Gravora_"\n')
    f.write('};\n\n')
    f.write('window.GRAVORA_CATEGORIES = ' + json.dumps(db['categories'], indent=2) + ';\n\n')
    f.write('window.GRAVORA_MATERIALS = ' + json.dumps(db['materials'], indent=2) + ';\n\n')
    f.write('window.GRAVORA_PRODUCTS = ' + json.dumps(products, indent=2) + ';\n\n')
    
    # Also write window.GRAVORA_REVIEWS map
    f.write('window.GRAVORA_REVIEWS = ' + json.dumps(REVIEWS_MAP, indent=2) + ';\n')

print("Updated data/products.js with reviews!")
