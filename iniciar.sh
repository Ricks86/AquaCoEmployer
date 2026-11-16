#!/usr/bin/env bash

# Obtener la ruta base del proyecto
BASE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$BASE_DIR/backend"
FRONTEND_DIR="$BASE_DIR/formulario-entrevistas"

if [ -f "/home/duckyrichii/.jdks/temurin-21.0.11/bin/java" ]; then
    export JAVA_HOME="/home/duckyrichii/.jdks/temurin-21.0.11"
elif [ -f "$HOME/.jdks/temurin-21.0.11/bin/java" ]; then
    export JAVA_HOME="$HOME/.jdks/temurin-21.0.11"
elif [ -f "/usr/lib/jvm/java-21-openjdk/bin/java" ]; then
    export JAVA_HOME="/usr/lib/jvm/java-21-openjdk"
elif command -v java >/dev/null 2>&1; then
    export JAVA_HOME="$(dirname "$(dirname "$(readlink -f "$(which java)")")")"
fi
export PATH="$JAVA_HOME/bin:$PATH"

# Configurar Wallet de Oracle por defecto dentro del proyecto
# NOTA: Si la ruta tiene espacios (ej. 'Proyecto SAC'), Oracle JDBC falla al parsear TNS_ADMIN.
# Se crea automáticamente un enlace simbólico sin espacios en ~/.oracle_wallet_sac
if [ -z "$TNS_ADMIN" ]; then
    WALLET_TARGET="$BACKEND_DIR/wallet"
    if [[ "$WALLET_TARGET" =~ [[:space:]] ]]; then
        WALLET_LINK="$HOME/.oracle_wallet_sac"
        ln -sfn "$WALLET_TARGET" "$WALLET_LINK"
        export TNS_ADMIN="$WALLET_LINK"
    else
        export TNS_ADMIN="$WALLET_TARGET"
    fi
fi

echo "=========================================================="
echo "  Iniciando Proyecto Completo (Backend + Frontend)"
echo "=========================================================="

# Función para limpiar procesos al salir
cleanup() {
    echo ""
    echo "Deteniendo servicios..."
    if [ -n "$BACKEND_PID" ]; then
        kill "$BACKEND_PID" 2>/dev/null
    fi
    if [ -n "$FRONTEND_PID" ]; then
        kill "$FRONTEND_PID" 2>/dev/null
    fi
    # Asegurar liberación de puertos
    fuser -k 8080/tcp 2>/dev/null
    fuser -k 5173/tcp 2>/dev/null
    echo "Servicios detenidos correctamente."
    exit 0
}

trap cleanup SIGINT SIGTERM EXIT

# 1. Iniciar Backend (Spring Boot)
echo "-> Iniciando Backend (Spring Boot en http://localhost:8080)..."
cd "$BACKEND_DIR" || exit 1
chmod +x ./mvnw 2>/dev/null
./mvnw spring-boot:run > "$BASE_DIR/backend.log" 2>&1 &
BACKEND_PID=$!

# 2. Iniciar Frontend (Vite React)
echo "-> Iniciando Frontend (React Vite en http://localhost:5173)..."
cd "$FRONTEND_DIR" || exit 1
npm run dev &
FRONTEND_PID=$!

echo "=========================================================="
echo "  [OK] Backend corriendo en:   http://localhost:8080"
echo "  [OK] Frontend corriendo en:  http://localhost:5173"
echo "  [LOG] Logs del backend en:   $BASE_DIR/backend.log"
echo "=========================================================="
echo "Presiona Ctrl + C en cualquier momento para detener ambos."

# Esperar 3 segundos e intentar abrir el navegador automáticamente
(sleep 3 && xdg-open http://localhost:5173 2>/dev/null) &

# Esperar a que terminen los procesos
wait $FRONTEND_PID $BACKEND_PID
