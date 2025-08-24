## DISCUSION FORUM FOR MACHINE OPERATORS
## APPLICATION WILL RUN ON NODE VIRTUAL MACHINE 20
NVM20 supports db used natively. 


## TO SET NVM
```bash
nvm install 20
nvm use 20
node -v 
```

## Run
```bash
cd backend
npm install
npm run dev
# then open http://localhost:3000
```
### Seed some more dummy data
```bash
cd op-disc/backend
npm install
npm run seed         # adds demo categories, threads, comments
npm run dev          # start the app again
```

## Clean DB and seed dummy data
```bash
cd op-disc/backend
npm run reset:db     # deletes the SQLite file
npm run dev          # app will recreate schema + built-in seed (admin/users/categories)
npm run seed         # then add the bigger demo set
```

## Demo logins
- Admin: **99999**
- Users: **10001**, **10002**

## Roles
- **Admin**: add/remove users, categories, threads, comments.
- **User**: create threads & comments; remove own comments.

### New Thread overlay
Click **+ Thread** to choose a category and enter a required title. If you're viewing a category, it is preselected.