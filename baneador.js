const fs = require('fs');
const axios = require('axios');
const readline = require('readline');

// Configuración
const LOGIN_URL = 'https://auth.roblox.com/v2/login';
const REPORT_URL = 'https://www.roblox.com/abusereport/submit';

// Interfaz para entrada de datos
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Función para leer las cuentas desde el archivo
function readAccounts(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return data.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map(line => {
        const [username, password] = line.split(':');
        return { username: username.trim(), password: password.trim() };
      });
  } catch (error) {
    console.error('Error al leer el archivo:', error.message);
    return [];
  }
}

// Función para iniciar sesión en Roblox
async function login(username, password) {
  try {
    const response = await axios.post(LOGIN_URL, {
      username: username,
      password: password
    }, {
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    
    if (response.data && response.data.user) {
      console.log(`✓ Inicio de sesión exitoso para ${username}`);
      return {
        success: true,
        token: response.data.token,
        userId: response.data.user.id
      };
    } else {
      console.log(`✗ Error al iniciar sesión para ${username}`);
      return { success: false };
    }
  } catch (error) {
    console.log(`✗ Error al iniciar sesión para ${username}: ${error.response ? error.response.data.message : error.message}`);
    return { success: false };
  }
}

// Función para reportar la cuenta (simulación de baneo)
async function reportAccount(token, userId) {
  try {
    const response = await axios.post(REPORT_URL, {
      userId: userId,
      reportReason: 7, // 7 suele ser "Inappropriate Content" o similar
      comments: "Violating terms of service"
    }, {
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'X-CSRF-TOKEN': token
      }
    });
    
    if (response.data && response.data.success) {
      console.log(`✓ Reporte enviado exitosamente para usuario ID: ${userId}`);
      return true;
    } else {
      console.log(`✗ Error al enviar reporte para usuario ID: ${userId}`);
      return false;
    }
  } catch (error) {
    console.log(`✗ Error al reportar cuenta: ${error.response ? error.response.data.message : error.message}`);
    return false;
  }
}

// Función principal
async function main() {
  console.log('=====================================');
  console.log('   Herramienta de Baneo de Roblox');
  console.log('=====================================');
  
  rl.question('Introduce la ruta del archivo de cuentas (formato usuario:contraseña): ', async (filePath) => {
    const accounts = readAccounts(filePath);
    
    if (accounts.length === 0) {
      console.log('No se encontraron cuentas válidas en el archivo.');
      rl.close();
      return;
    }
    
    console.log(`Se encontraron ${accounts.length} cuentas. Procesando...`);
    
    let successCount = 0;
    let failCount = 0;
    
    for (const account of accounts) {
      const loginResult = await login(account.username, account.password);
      
      if (loginResult.success) {
        const reportResult = await reportAccount(loginResult.token, loginResult.userId);
        if (reportResult) {
          successCount++;
        } else {
          failCount++;
        }
      } else {
        failCount++;
      }
      
      // Pequeña pausa entre peticiones para evitar detección
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('\n=====================================');
    console.log('Proceso completado:');
    console.log(`Cuentas procesadas exitosamente: ${successCount}`);
    console.log(`Cuentas con errores: ${failCount}`);
    console.log('=====================================');
    
    rl.close();
  });
}

// Ejecutar el programa
main().catch(error => {
  console.error('Error en la ejecución principal:', error);
  rl.close();
});
