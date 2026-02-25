# 🚀 Hosting & Deployment Guide (Vercel)

This project is structured as a full-stack application with a **React Frontend** and a **Node.js/Express Backend**. Here is how to deploy it using Vercel.

## 📋 Prerequisites
1. A [Vercel](https://vercel.com) account.
2. The project pushed to a GitHub repository.

---

## 1. Deploying the Backend (`mongodb-service`)

> **⚠️ Note on WhatsApp Service:** This backend uses `whatsapp-web.js`, which launches a headless browser. Vercel's **Serverless Functions** have a strict timeout (usually 10-60s) and are stateless. This means the WhatsApp connection may not stay active. For a stable WhatsApp bot, we recommend a persistent server like **Railway**, **Render**, or **DigitalOcean**. However, the rest of the API will work fine on Vercel.

### Steps:
1. Go to the [Vercel Dashboard](https://vercel.com/dashboard) and click **"Add New"** > **"Project"**.
2. Select your repository.
3. In the configuration stage:
   - **Project Name**: `nexarats-api` (or similar)
   - **Framework Preset**: `Other`
   - **Root Directory**: `mongodb-service`
4. **Environment Variables**: Add your `MONGODB_URI` from your `.env` file.
5. Click **"Deploy"**.

---

## 2. Deploying the Frontend (`frontend`)

### Steps:
1. Go to the Vercel Dashboard and click **"Add New"** > **"Project"**.
2. Select the **same** repository.
3. In the configuration stage:
   - **Project Name**: `nexarats-store` (or similar)
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
4. **Environment Variables**:
   - `VITE_API_URL`: Use the **deployment URL** of your backend (e.g., `https://nexarats-api.vercel.app/api`).
5. Click **"Deploy"**.

---

## 🛠️ Deployment Checklist
- [ ] **MongoDB Access**: Ensure your MongoDB Atlas cluster allows connections from all IP addresses (`0.0.0.0/0`), as Vercel uses dynamic IPs.
- [ ] **CORS**: The backend is already configured to handle CORS, which allows your frontend to talk to it.
- [ ] **API URL**: Make sure your `VITE_API_URL` environment variable includes the `/api` suffix.

---

## 💡 Pro Tip: Persistent Hosting
If you find that the **WhatsApp OTP/Features** stop working after deployment, you should move the **backend** to a persistent hosting service:
- **[Railway.app](https://railway.app)**: Best for Node.js apps with heavy dependencies like Puppeteer.
- **[Render.com](https://render.com)**: Good free tier for web services.
