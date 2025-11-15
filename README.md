# Notion Database Visualizer

A web app that turns a Notion database into an interactive mind map. Paste in your Notion integration token, pick a database, and explore how pages relate through relation properties. 

## Getting a Notion Token

1. Visit [Notion My Integrations](https://www.notion.so/my-integrations) and create a new internal integration.
2. Copy the "Internal Integration Token".
3. Share the database you want to explore with this integration inside Notion so it can read pages.


## Notes & Limitations

- Tokens never leave the browser; authentication is a simple paste flow with localStorage persistence.
- Each query fetches up to the first 100 pages of a database (demo limitation).
- Relation edges are derived from the first relation-type property that has data; if none exist, nodes appear unconnected.

## Things to change
Improve relationship logic -- use backlinks in pages themselves rather than the database logic
Make movement of nodes snappier