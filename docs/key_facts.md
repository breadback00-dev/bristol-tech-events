# Key Facts (ports, env vars, external services)

## Local Dev Ports
- Next.js dev server: `http://localhost:3000`
- Inngest dev server: `http://localhost:8288`
- Supabase local studio: `http://localhost:54323`
- Supabase local API: `http://localhost:54321`

## Required Environment Variables

```
# .env.local (never commit this file)
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

MEETUP_API_KEY=
EVENTBRITE_API_KEY=

RESEND_API_KEY=
NEWSLETTER_FROM_EMAIL=hello@bristoltechevents.co.uk

INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=

OPENAI_API_KEY=  # only used for embedding generation (pgvector) and LLM fallback parsing
```

## External Services
- **Supabase**: Database, auth, storage. Project dashboard at supabase.com
- **Vercel**: Deployment. Connects to GitHub main branch.
- **Inngest**: Job scheduling. Dashboard at app.inngest.com
- **Resend**: Email delivery. Dashboard at resend.com
- **Meetup API**: https://www.meetup.com/api/schema — requires OAuth2
- **Eventbrite API**: https://www.eventbrite.com/platform/api — requires private token

## Bristol Tech Coverage Areas
- **Temple Meads / BS1**: Engine Shed, Watershed, Passenger Shed
- **Aztec West / BS32**: North Bristol tech park (Airbus, many scale-ups)
- **City Centre / BS8**: SETsquared, University of Bristol
- **Clifton / BS8**: Various co-working spaces
- **Southville / BS3**: Creative tech / digital agencies

## Key Bristol Postcodes
- Engine Shed: BS1 6QH
- SETsquared: BS8 1TH
- Aztec West: BS32 4AQ
