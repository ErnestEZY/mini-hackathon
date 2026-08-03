# Survive Uni

**Survive the week, not the semester.**

A student web app to track deadlines, plan study blocks, coordinate with friends, navigate campus, join clubs, and find academic resources — with XP, badges, streaks, alerts, and dark mode. Plain HTML, CSS, and JavaScript.

## Structure

```
index.html              ← Public landing page (marketing / intro)
pages/
  login.html            ← Sign in
  dashboard.html        ← Student home (profile + XP after login)
  life.html / week.html / study.html / squad.html / campus.html
  clubs.html / library.html / billing.html / transcript.html / feedback.html / bulletin.html
css/styles.css
js/shared.js + page scripts
```

## Flow

1. **`index.html`** — public home before sign-in
2. **`pages/login.html`** — demo login
3. **`pages/dashboard.html`** — personal HQ with rewards, profile, quick links

## Demo login

| Name | Email | Password |
|------|-------|----------|
| Alex Mercer | alex@surviveuni.edu | student123 |
| Sam Chen | sam@surviveuni.edu | squad456 |

## Run locally

```bash
npx serve .
```

Open `http://localhost:3000/index.html`

## Global UI

- **Dark / light mode** — sidebar footer (app) or landing header (public index)
- **Notifications & account** — sidebar footer, not beside the logo
- **Scroll to top** — floating ↑ button bottom-right
