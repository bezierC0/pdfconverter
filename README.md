# PDF Converter

A simple desktop application built with Electron and React for converting files to and from PDF format.

## Features

- **Markdown to PDF**: Convert one or more Markdown files (`.md`) into PDF documents.
- **PDF to JPG**: Extract pages from a PDF file and save them as JPG images.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (which includes npm)

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/your-username/pdfconverter.git
    cd pdfconverter
    ```

2.  Install the dependencies:
    ```bash
    npm install
    ```

### Running the Application

To run the application in development mode, use the following command:

```bash
npm start
```

This will first build the application using webpack and then launch it with Electron.

## Building the Application

To build the application for your current platform, run:

```bash
npm run dist
```

This will create a distributable package in the `dist` directory.

## License

[MIT](./LICENSE)
