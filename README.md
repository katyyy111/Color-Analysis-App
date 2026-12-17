# Color Analysis App - an app to help you find your best colors
![Main page](./lib/main_page.png)
The app consists of 2 quizes:
 - one including color-picking the shades of the features most important for analysis
 - one including close-ended questions to help understand the reactions of your skin

The data-flow of the analysis:
`
 Quiz answers --> Gemini API --> (analysis) --> /results page
`

## Technology

This is a [Next.js](https://nextjs.org) project.

### Running the project

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
