import express from 'express';
import path from 'path';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { mergepdf } from './merge.js';

import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const upload = multer({ dest: 'uploads/' });
app.use('/static', express.static('public'));  // 👈 ADD THIS
app.use('/uploads', express.static('uploads'));

const port = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, "templates/index.html"));
});

// app.post('/marge', upload.array('pdfs', 2), async (req, res) => {
//   let d=await mergepdf(
//     path.join(__dirname, req.files[0].path),
//     path.join(__dirname, req.files[1].path)
//   );

//   res.redirect(`http://localhost:3000/static/${d}.pdf`);
// });

function isRealPDF(filePath) {
  const buffer = fs.readFileSync(filePath);
  const header = buffer.toString('utf8', 0, 5);
  return header === '%PDF-';
}

app.post('/marge', upload.array('pdfs'), (req, res) => {

  if (!req.files || req.files.length === 0) {
    return res.send("No files uploaded");
  }
  //Validate each uploaded file
  for (let file of req.files) {
    if (!isRealPDF(file.path)) {

      // delete invalid file
      fs.unlinkSync(file.path);

      return res.status(400).send(`Invalid PDF file: ${file.originalname}`);
    }
  }

  let fileLinks = req.files.map(file => {
    return `<li>
              <a href="/uploads/${file.filename}" target="_blank">
                ${file.originalname}
              </a>
            </li>`;
  }).join("");

 res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/css/bootstrap.min.css">
      <title>Uploaded PDFs</title>
      <style>
        body { background-color: #f8f9fa; }
        .card { margin: 50px auto; max-width: 700px; box-shadow: 0 4px 10px rgba(0,0,0,0.1); border-radius: 10px; }
        .list-group-item a { text-decoration: none; color: #007bff; }
        .list-group-item a:hover { text-decoration: underline; }
        .info-text { font-size: 0.9rem; color: #6c757d; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <div class="card-body">
            <h2 class="card-title text-center mb-3">Uploaded PDFs</h2>
            <p class="text-center info-text">
              Note: Files are temporarily stored on the server and will be deleted after merging.  
              No files are saved permanently.
            </p>

           <ul>${fileLinks}</ul>

            <form action="/finalmerge" method="post">
              ${req.files.map(file =>
                `<input type="hidden" name="files" value="${file.path}">`
              ).join('')}
              <button type="submit" class="btn btn-success btn-block">Merge PDFs</button>
            </form>
          </div>
        </div>
      </div>
      <script src="https://code.jquery.com/jquery-3.5.1.slim.min.js"></script>
      <script src="https://cdn.jsdelivr.net/npm/bootstrap@4.6.2/dist/js/bootstrap.bundle.min.js"></script>
    </body>
    </html>
  `);
});

app.use(express.urlencoded({ extended: true }));



app.post('/finalmerge', async (req, res) => {

  try {
    let files = req.body.files;
    if (!Array.isArray(files)) {
      files = [files];
    }
    files = files.map(f => String(f));
    // Merge PDFs
    const d = await mergepdf(files);
     const mergedFilePath = path.join(__dirname, 'public', `${d}.pdf`);
    //res.send(mergedFilePath);
    // Delete uploaded input files
    files.forEach(file => {
        if (fs.existsSync(file)) {
        fs.unlinkSync(file);
        }
    });
    // Delete merged file after download
   res.download(mergedFilePath, 'merged.pdf', (err) => {
        if (err) {
            console.error('Download error:', err);
        }

        // Delete merged file after sending
        if (fs.existsSync(mergedFilePath)) {
            fs.unlinkSync(mergedFilePath);
            console.log('Merged file deleted.');
        }
    });
    //res.redirect(`http://localhost:3000/static/${d}.pdf`)       

  } catch (err) {
    console.error(err);
    res.status(500).send("Something went wrong");
  }

});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});