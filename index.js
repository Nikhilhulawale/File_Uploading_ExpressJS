require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 5000;

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log("📁 'uploads' folder created automatically");
}


app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));


const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/signup_upload_db';
mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => {
    console.error(' MongoDB connection error:', err.message);
    process.exit(1);
  });


const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${file.fieldname}-${Date.now()}${ext}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) cb(null, true);
    else cb(new Error('Only JPEG and PNG files are allowed'));
  }
});


app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

app.post('/signup', upload.single('profilePic'), async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).send('<h3>Please fill all required fields.</h3><a href="/">Back</a>');
    }
  
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).send('<h3>Email already registered.</h3><a href="/">Back</a>');
    }
    if (!req.file) {
      return res.status(400).send('<h3>Please upload a profile picture.</h3><a href="/">Back</a>');
    }

    const user = new User({
      name,
      email,
      password, 
      profilePicPath: req.file.path.replace('\\', '/')
    });

    await user.save();

    res.send(`
      <h2>✅ Signup Successful</h2>
      <p><strong>Name:</strong> ${user.name}</p>
      <p><strong>Email:</strong> ${user.email}</p>
      <p><strong>Profile Picture:</strong></p>
      <img src="/${user.profilePicPath}" width="150" />
      <br/><br/>
      <a href="/">Back to Signup</a>
    `);
  } catch (err) {
    console.error(err);
    res.status(500).send('<h3>Server error. See console for details.</h3><a href="/">Back</a>');
  }
});

app.listen(PORT, () => console.log(` Server running on http://localhost:${PORT}`));
