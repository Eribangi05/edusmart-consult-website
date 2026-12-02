<?php
/* EduSmart enquiries inbox: configuration.
   Save a copy of this file as  edusmart-cms-config.php  in the folder ABOVE public_html
   (in cPanel File Manager that is your home folder, the one that contains public_html).
   Never put it inside public_html, and never share it or paste its contents in a chat or email. */
return [
    'db_host'     => 'localhost',
    'db_port'     => 3306,
    'db_name'     => 'edusmart_cms',
    'db_user'     => 'edusmart_cmsuser',
    'db_pass'     => 'PASTE-THE-DATABASE-PASSWORD-HERE',

    // Used once, on /admin/setup.php, to create the first administrator. Make it a long random string
    // (for example 4 unrelated words and 6 digits, 30+ characters). DELETE this line after setup is done.
    'setup_token' => 'CHOOSE-A-LONG-RANDOM-STRING-AND-KEEP-IT-SECRET',

    'timezone'    => 'Africa/Kigali',
];
