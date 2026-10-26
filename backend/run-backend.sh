#!/usr/bin/env bash
cd "$(dirname "$0")" || exit 1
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

if [ -z "$TNS_ADMIN" ]; then
    export TNS_ADMIN="$(pwd)/wallet"
fi

chmod +x ./mvnw 2>/dev/null
./mvnw spring-boot:run
