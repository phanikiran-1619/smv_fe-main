# Smart Vehicle Frontend (SMV_FE)

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## 🚀 Getting Started

To run the development server locally:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open your browser and navigate to [http://localhost:3000](http://localhost:3000) to see the app.

You can start editing the page by modifying:

```
app/page.tsx
```

The page auto-updates as you edit the file.

> This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to optimize and load [Geist](https://vercel.com/font), a font family by Vercel.

---

## 📚 Learn More

- [Next.js Documentation](https://nextjs.org/docs) – Learn about Next.js features and APIs.
- [Learn Next.js](https://nextjs.org/learn) – An interactive Next.js tutorial.
- [Next.js GitHub Repository](https://github.com/vercel/next.js) – Give feedback or contribute.

---

## 🚀 Deployment Guide – SMV_FE

### 🧰 Prerequisites

- A remote server with SSH access (e.g., using PuTTY)
- Docker and Docker Compose installed
- `.env` file with proper environment variables
- Google Maps API key
- Built Next.js application files
- SCP for file transfer from local to remote server

---

### 🔐 Step 1: Access the Remote Server

```bash
ssh appusr@68.178.203.99
```

Replace `appusr` with your server username and update the IP address if needed.

---

### 📁 Step 2: Navigate to the Deployment Directory

```bash
cd /home/appusr/application/smv_fe/smv_fe
```

---

### 🧹 Step 3: Clean Previous Builds

```bash
rm -rf *
```

---

### 📤 Step 4: Copy Files from Local to Server

```bash
scp -r "C:\Users\phanikiran\OneDrive\Desktop\smv1\smv_fe" appusr@68.178.203.99:/home/appusr/application/smv_fe
```

Replace paths as needed based on your setup.

---

### 🐳 Step 5: Build Docker Image

```bash
sudo docker build -t smartvehicle-fe .
```

This builds the Docker image named `smartvehicle-fe`.

---

### 🏃 Step 6: Run Docker Container

```bash
sudo docker run --env-file .env -e NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="YOUR_API_KEY" -p 4000:4000 -d smartvehicle-fe
```

Replace `YOUR_API_KEY` with your actual Google Maps API key.

---

### ✅ Step 7: Verify the Deployment

```bash
sudo docker ps | grep 4000
```

This shows if your container is up and running on port 4000.

---

### 🛑 Step 8: Stop a Running Container

```bash
sudo docker stop <container_id>
```

Replace `<container_id>` with the actual container ID.

---

### 🔪 Step 9: Kill Process (if needed)

```bash
sudo kill -9 <process_id>
```

Use this only if the process refuses to stop with Docker commands.

---

### ❗ Troubleshooting

- **Port Already in Use**:
  ```bash
  sudo kill -9 <process_id>
  ```

- **Docker Image Not Found**:
  Check if your image is built correctly:
  ```bash
  sudo docker images
  ```

---

## ✅ Conclusion

Following this guide ensures a smooth deployment of the **SMV_FE** project using Docker on your remote server.
