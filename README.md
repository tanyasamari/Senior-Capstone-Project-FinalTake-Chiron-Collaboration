# CPSC491-5-10Merge
CPSC 491 Group 5 &amp; 10 Merged Repository. FinalTake (media review app) and Chiron CMS (security compliance platform) integrated application.

## Team Members ##

### Group 5 ###
* Alan Campos (**Github:** argelalan)
* Amal Suresh (**Github:** AmalxSuresh)
* Dominic Davis (**Github:** DOM-SB)
* Steven Song (**Github:** stsong0812)

### Group 10 ###
* Nicholas Kim (**Github:** nick0laskim)
* Suanna Shih (**Github:** Suanna0323)
* Tanya Samari (**Github:** tanyasamari)
* Quynh Pronk (**Github:** staticbrain)

## Setup ##

1. In the downloaded project files, check if the `.env` files exists in the `frontend` folder. If it does not exist, create a file named `.env` in `frontend` and paste the following text in the file:
```
VITE_FIREBASE_API_KEY=AIzaSyDzEYErVImyJjO5In-JCOzQoYETamGm-ls
VITE_FIREBASE_AUTH_DOMAIN=durable-limiter-471623-j5.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=durable-limiter-471623-j5
VITE_FIREBASE_STORAGE_BUCKET=durable-limiter-471623-j5.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=833712160375
VITE_FIREBASE_APP_ID=1:833712160375:web:944cc1489dca2a5590d072
``` 
2. Open a command line prompt ("CLI") program, such as Terminal, and navigate to the folder in which the project files are stored.
3. In the CLI program, input the command `cd frontend` and press the "Enter" button.
4. **If running this application for the first time:** Run either one of the two commands in the CLI program: `npm install` or `npm install ci`. Otherwise, skip to step 5.
5. Run `npm run dev` in the CLI program.
