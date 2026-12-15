# Project Decisions
- Database: PostgreSQL 16 with pg (raw SQL, no ORM)
- Auth: 15-min access token (memory) + rotating refresh token (HttpOnly cookie, hashed in DB)
- Cart: SQL source of truth + React Context cache
- Payments: COD + Razorpay (signature verified server-side)
- Revenue: Paid online OR delivered COD, minus refunds, excluding cancelled
- State management: React Context API
- Deployment target: Netlify (frontend), Render (API), Neon (PostgreSQL), Cloudinary (images)