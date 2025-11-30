<?php
// Ρυθμίσεις για διαχείριση σφαλμάτων (κρύβουμε τα errors από το output για να μην χαλάει το JSON)
error_reporting(E_ALL);
ini_set('display_errors', 0);

// Ξεκινάμε το session για το Login
session_start();

// Ορίζουμε ότι η απάντηση θα είναι πάντα JSON
header('Content-Type: application/json; charset=utf-8');

// --- ΡΥΘΜΙΣΕΙΣ PATHS (ΑΠΟΛΥΤΑ ΜΟΝΟΠΑΤΙΑ) ---
// Το __DIR__ μας δίνει τον φάκελο που βρίσκεται το αρχείο api.php
$BASE_DIR = __DIR__ . DIRECTORY_SEPARATOR;
$BACKUP_DIR = $BASE_DIR . 'backups' . DIRECTORY_SEPARATOR;
$MEDIA_DIR = $BASE_DIR . 'media' . DIRECTORY_SEPARATOR;
$PIN = '1234#'; // Ο κωδικός πρόσβασης

// Δημιουργία φακέλων αν δεν υπάρχουν (με πλήρη δικαιώματα)
if (!is_dir($BACKUP_DIR)) {
    mkdir($BACKUP_DIR, 0777, true);
}
if (!is_dir($MEDIA_DIR)) {
    mkdir($MEDIA_DIR, 0777, true);
}

// Λήψη της ενέργειας (action) από το request
$action = $_POST['action'] ?? '';

// ==========================================
// 0. CHECK AUTH (Έλεγχος αν είμαστε ήδη μέσα)
// ==========================================
if ($action === 'check_auth') {
    if (isset($_SESSION['loggedin']) && $_SESSION['loggedin'] === true) {
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error']);
    }
    exit;
}

// ==========================================
// 1. LOGIN (Είσοδος με PIN)
// ==========================================
if ($action === 'login') {
    if (($_POST['pin'] ?? '') === $PIN) {
        $_SESSION['loggedin'] = true;
        echo json_encode(['status' => 'success']);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Invalid PIN']);
    }
    exit;
}

// ==========================================
// SECURITY GUARD (Απαγορεύει πρόσβαση χωρίς login)
// ==========================================
// Εξαίρεση: Το 'send_email' είναι δημόσιο (για τη φόρμα επικοινωνίας)
if ((!isset($_SESSION['loggedin']) || $_SESSION['loggedin'] !== true) && $action !== 'send_email') {
    http_response_code(403);
    echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
    exit;
}

// ==========================================
// 2. SAVE DATA (Αποθήκευση δεδομένων)
// ==========================================
if ($action === 'save') {
    $target = $_POST['target'] ?? 'course'; 
    $jsonContent = $_POST['data'] ?? '';

    if (empty($jsonContent)) {
        echo json_encode(['status' => 'error', 'message' => 'No data received']);
        exit;
    }

    // Επιλογή αρχείου στόχου ανάλογα με το target
    if ($target === 'magazine') {
        $filename = 'magazine.js';
        $varName = 'MAGAZINE_DATA';
        $prefix = 'magazine_';
    } elseif ($target === 'menu') {
        $filename = 'menu.js';
        $varName = 'MENU_DATA';
        $prefix = 'menu_';
    } else {
        $filename = 'data.js';
        $varName = 'COURSE_DATA';
        $prefix = 'data_';
    }

    $dataFile = $BASE_DIR . $filename;

    // 1. Δημιουργία Backup (αν υπάρχει το αρχείο)
    if (file_exists($dataFile)) {
        $timestamp = date('Y-m-d_His'); // Safe timestamp for filenames
        $backupFile = $BACKUP_DIR . $prefix . $timestamp . '.js';
        copy($dataFile, $backupFile);
    }

    // 2. Αποθήκευση νέων δεδομένων
    // Προσθέτουμε το "var X = ...;" για να είναι valid JS αρχείο
    $fileContent = "var " . $varName . " = " . $jsonContent . ";";
    
    if (file_put_contents($dataFile, $fileContent) !== false) {
        echo json_encode(['status' => 'success', 'target' => $target]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Write failed. Check permissions.']);
    }
    exit;
}

// ==========================================
// 3. LIST BACKUPS (Λίστα αντιγράφων)
// ==========================================
if ($action === 'list_backups') {
    $files = glob($BACKUP_DIR . '*.js');
    $backups = [];

    if ($files) {
        foreach ($files as $file) {
            $name = basename($file);
            // Αναγνώριση τύπου από το όνομα
            if (strpos($name, 'magazine') !== false) $type = 'MAGAZINE';
            elseif (strpos($name, 'menu') !== false) $type = 'MENU';
            else $type = 'COURSE';
            
            $backups[] = [
                'file' => $name,
                'date' => date("d/m/Y H:i:s", filemtime($file)),
                'type' => $type,
                'size' => round(filesize($file) / 1024, 2) . ' KB'
            ];
        }
        // Ταξινόμηση: Νεότερα πρώτα
        usort($backups, function($a, $b) {
            return filemtime($BACKUP_DIR . $b['file']) - filemtime($BACKUP_DIR . $a['file']);
        });
    }

    echo json_encode(['status' => 'success', 'backups' => $backups]);
    exit;
}

// ==========================================
// 4. RESTORE BACKUP (Επαναφορά)
// ==========================================
if ($action === 'restore') {
    $filename = $_POST['filename'] ?? '';
    $source = $BACKUP_DIR . $filename;
    
    if (!file_exists($source)) {
        echo json_encode(['status' => 'error', 'message' => 'Backup file not found']);
        exit;
    }

    // Smart Restore: Βρίσκουμε πού να το επαναφέρουμε
    if (strpos($filename, 'magazine') !== false) {
        $targetFile = 'magazine.js';
    } elseif (strpos($filename, 'menu') !== false) {
        $targetFile = 'menu.js';
    } else {
        $targetFile = 'data.js';
    }
    $destination = $BASE_DIR . $targetFile;

    if (copy($source, $destination)) {
        echo json_encode(['status' => 'success', 'restored_to' => $targetFile]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Restore copy failed']);
    }
    exit;
}

// ==========================================
// 5. UPLOAD FILES (Ανέβασμα αρχείων)
// ==========================================
if ($action === 'upload') {
    if (!isset($_FILES['file'])) {
        echo json_encode(['status' => 'error', 'message' => 'No file sent']);
        exit;
    }

    $file = $_FILES['file'];
    // Καθαρισμός ονόματος (Greeklish safe + unique ID)
    $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
    $cleanName = time() . '_' . uniqid() . '.' . $ext;
    $targetPath = $MEDIA_DIR . $cleanName;

    if (move_uploaded_file($file['tmp_name'], $targetPath)) {
        // Δημιουργία URL για το Frontend
        $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? "https" : "http");
        // Χρήση dirname για να βρούμε το path ανεξαρτήτως φακέλου
        $webPath = str_replace('\\', '/', dirname($_SERVER['PHP_SELF'])) . '/media/' . $cleanName;
        $fullUrl = "$protocol://$_SERVER[HTTP_HOST]" . $webPath;
        
        echo json_encode([
            'status' => 'success',
            'url' => $fullUrl,
            'name' => $file['name'],
            'size' => round($file['size'] / 1024, 1) . ' KB'
        ]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Move failed. Check folder permissions.']);
    }
    exit;
}

// ==========================================
// 6. SEND EMAIL (Φόρμα Επικοινωνίας)
// ==========================================
if ($action === 'send_email') {
    $to = "hagigiannis@gmail.com"; // Το email παραλαβής
    
    // Λήψη και καθαρισμός δεδομένων
    $service = strip_tags($_POST['service'] ?? '-');
    $name = strip_tags($_POST['name'] ?? '-');
    $clientEmail = strip_tags($_POST['email'] ?? '-');
    $phone = strip_tags($_POST['phone'] ?? '-');
    $msg = strip_tags($_POST['message'] ?? '-');
    
    $subject = "Aenaon Lead: " . $name . " (" . $service . ")";
    
    $emailBody = "Νέο αίτημα ενδιαφέροντος!\n\n";
    $emailBody .= "----------------------------------\n";
    $emailBody .= "Υπηρεσία: " . $service . "\n";
    $emailBody .= "Όνομα: " . $name . "\n";
    $emailBody .= "Email: " . $clientEmail . "\n";
    $emailBody .= "Τηλέφωνο: " . $phone . "\n";
    $emailBody .= "----------------------------------\n";
    $emailBody .= "Μήνυμα:\n" . $msg . "\n";

    // Headers για αποφυγή SPAM
    $serverEmail = "noreply@" . $_SERVER['SERVER_NAME']; 
    $headers = "From: " . $serverEmail . "\r\n";
    $headers .= "Reply-To: " . $clientEmail . "\r\n";
    $headers .= "X-Mailer: PHP/" . phpversion();

    // Αποστολή (το @ κρύβει warnings αν δεν υπάρχει mail server)
    if (@mail($to, $subject, $emailBody, $headers)) {
        echo json_encode(['status' => 'success']);
    } else {
        // Σε Localhost αυτό θα αποτύχει, είναι φυσιολογικό
        echo json_encode(['status' => 'error', 'message' => 'Mail failed (Localhost?)']);
    }
    exit;
}
?>