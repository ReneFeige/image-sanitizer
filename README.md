# Image Sanitizer

Image Sanitizer is a free, browser-based tool for protecting sensitive information in images and screenshots before sharing them.

Users can redact selected areas of an image and export the sanitized result without modifying the original image.

All image processing takes place locally in the browser. Images are never uploaded to a server.

## Deployment

A publicly accessible live demo is not currently planned.

The application will be deployed to a private, access-restricted environment. Continuous integration and continuous deployment (CI/CD) remain integral parts of the project.

The application can be built and run locally by following the instructions in the Getting Started section.

## Features

- Paste images and screenshots directly from the clipboard.
- Draw multiple rectangular redaction areas.
- Select, move and delete existing redaction rectangles.
- Permanently redact sensitive information by overwriting the affected image pixels.
- Preview the sanitized image before sharing.
- Download the sanitized image as a PNG file.
- Copy the sanitized image directly to the clipboard.
- Return to editing without modifying the original image.

## Privacy

Image Sanitizer is designed with privacy in mind:

- All image processing takes place locally in the browser.
- No images are uploaded to a server.
- No backend or database is required.
- Redactions are permanently applied to the exported image pixels rather than stored as removable overlays.
- The original image remains unchanged during editing.

## Tech Stack

- React
- TypeScript
- Vite
- HTML and CSS
- Native Browser APIs
- Vitest
- ESLint

## Technical Approach

The application separates the interactive editing interface from the underlying image processing logic.

During editing, the original image is displayed using an HTML image element with separate HTML overlays representing the redaction rectangles.

Rectangle coordinates are stored relative to the original image dimensions, independently of the displayed image size.

When applying redactions, the original image is drawn onto a separate HTML Canvas at its original resolution. The selected areas are then overwritten with opaque black pixels, and the resulting image is encoded as PNG.

The exported image can be downloaded or copied to the clipboard using native browser APIs.

Image processing and coordinate calculations are implemented independently of React wherever possible to improve testability and maintainability.

## Getting Started

### Prerequisites

- Node.js
- npm
- A modern web browser

### Installation

Clone the repository and navigate to the project directory.

Install the dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### Production Build

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## Testing and Code Quality

The project uses Vitest for automated unit testing and ESLint for static code analysis.

Unit tests cover core functionality, including:

- Image loading
- Coordinate transformations
- Rectangle creation and movement
- Image export
- File downloads
- Clipboard operations

Run the unit tests:

```bash
npm run test:run
```

Run the tests in watch mode:

```bash
npm test
```

Run ESLint:

```bash
npm run lint
```

## Project Status

Image Sanitizer is currently under active development.

The core image redaction and export functionality is implemented. Further development focuses on usability, automated testing, maintainability and continuous deployment.

The application is currently primarily designed for desktop browsers.

## Roadmap

### Planned

- Private, access-restricted deployment
- Automated CI/CD with GitHub Actions
- User interface and usability improvements
- Component and integration tests
- End-to-end tests with Playwright

### Potential Future Features

- Image metadata inspection and removal
- Image cropping
- Resizing existing redaction rectangles
- Additional image formats and export options

## Contributions

Image Sanitizer is a personal software project maintained independently.

External contributions and pull requests are not being accepted at this time.

## License

The source code is publicly available for transparency and review.

All rights to the original project code are reserved. No open-source license is currently granted.

Third-party dependencies remain subject to their respective licenses.

Third-party license information is automatically generated during the production build and written to `dist/THIRD_PARTY_LICENSES.md`.
