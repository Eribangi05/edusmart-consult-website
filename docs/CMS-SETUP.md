# Enquiries inbox: set-up guide (phase 1)

What it does: every message sent through the contact form, the consultation request form and the quote wizard is **also** saved in a private inbox at `https://www.edusmartconsult.rw/admin/`. You can search it, set a status (New, Under review, Contacted, Proposal requested, Proposal submitted, Won, Lost, Archived), add private notes, export to CSV and delete an enquiry if someone asks you to. The email through Formspree keeps working exactly as before. If the inbox is ever down, visitors still see "message sent".

## Before you start
- **PHP version.** The main site runs on PHP 5.6 (cPanel > MultiPHP Manager), which is too old. The `admin` and `api` folders each contain a line in their `.htaccess` that switches just those folders to PHP 8.2, so nothing else changes. Do not change the PHP version of the main domain: it would also change abasare, app, connect, lessonplan and timetable.
- The database `edusmart_cms` and the user `edusmart_cmsuser` exist, and you have saved the user's password somewhere safe.
- You have uploaded the update zip (it adds the `admin` and `api` folders and updated website files).

## Step 1. Create the configuration file (once)
1. In cPanel open **File Manager**. Go to your **home folder**, the one that contains `public_html` (not inside `public_html`).
2. Click **+ File**, name it `edusmart-cms-config.php`, and click **Create New File**.
3. Right-click it, choose **Edit**, and paste in the contents of `docs/cms/edusmart-cms-config.sample.php` (a copy is in the update package notes, or ask me to paste it again).
4. Replace `PASTE-THE-DATABASE-PASSWORD-HERE` with the password of `edusmart_cmsuser`.
5. Replace `CHOOSE-A-LONG-RANDOM-STRING-AND-KEEP-IT-SECRET` with a long random string of your own (30 or more characters). This is your one-time setup token. Write it down; you need it in step 3.
6. Save. Leave the file's permissions at the default (644). The file is outside `public_html`, so visitors cannot open it. If the page later says the server is not allowed to read it, set permissions to 644 or 640.

Never share this file or paste its contents in a chat.

## Step 2. Check the folders are in place
Inside `public_html` you should now see `admin` and `api` folders. If you uploaded the update zip, they are there.

## Step 3. Create your administrator account (once)
1. Open `https://www.edusmartconsult.rw/admin/setup.php`.
2. Enter your setup token, your name, your email and a password of **12 characters or more** (a long phrase is best).
3. Click **Create administrator**. The page then switches itself off for good.

## Step 4. Remove the setup token
Edit `edusmart-cms-config.php` again and delete the whole `setup_token` line. Save.

## Step 5. Sign in and test
1. Open `https://www.edusmartconsult.rw/admin/` (or `https://www.edusmartconsult.rw/admin/login.php`) and sign in.
2. In another browser window, send a test message through the website's contact form.
3. Refresh the inbox. Your test should appear with a reference like `EDU-261202-AB3K`. Open it, change the status, add a note, then delete the test with the **Delete permanently** button.

## Daily use
- New enquiries show with a yellow **New** label. Set the status as you work on them.
- **Export CSV** downloads what you are looking at (the current filter or search) for Excel.
- **Password** (top right) changes your password. Do this if you think anyone else saw it.
- **Sign out** when you finish, especially on a shared computer.

## If something goes wrong
| What you see | What to do |
|---|---|
| "Setup is switched off" | The `setup_token` line is missing or shorter than 16 characters. Check step 1. |
| Blank page, "HTTP ERROR 500" | The folder is running on the old PHP 5.6. Check that `admin/.htaccess` and `api/.htaccess` contain the `AddHandler application/x-httpd-ea-php82` line. The server's PHP error log is `/home/edusmart/logs/php.error.log`. |
| "The configuration file was not found" (it also tells you the exact folder it looked in) | `edusmart-cms-config.php` is missing, misspelt, or saved inside `public_html`. It belongs in the folder that CONTAINS `public_html`. |
| "The configuration file was found, but it is not in the right format" | The first line of the file must be exactly `<?php`, with nothing before it (no spaces, no blank line). The settings must be inside `return [ ... ];`. |
| "The configuration file was found, but it contains a typing error" | A quote, comma or semicolon is missing or doubled. Every setting line ends with a comma and quotes come in pairs. |
| "The website cannot connect to the database" | `db_name`, `db_user` or `db_pass` in the configuration file is wrong. Copy the names exactly from cPanel and re-type the password. |
| "Something went wrong" | The configuration file is missing, in the wrong folder, or the database password is wrong. Check step 1. Details are in cPanel under **Metrics > Errors**. |
| "The setup token is not correct" | The token you typed differs from the one in the file. |
| "Too many attempts" | Wait 15 minutes. This limit protects against password guessing. |
| Test message does not appear | The visitor still got their email through Formspree. Check the configuration file and the database name, user and password, then try again. |

## Safety notes
- The inbox holds personal details. Keep the administrator password private and use a different password from your other accounts.
- Back up the database now and then (cPanel **Backup** includes databases).
- Anyone who asks for their data to be removed: open their enquiry and use **Delete permanently**. Search by their email to find all of theirs.
- The visitor's address is used to limit spam (8 messages an hour per address). It is stored only in a small table that clears itself after a day.
