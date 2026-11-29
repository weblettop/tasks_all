#!/usr/bin/env bash

#################################
## Run application in DEV mode ##
#################################

started_at=$(date +"%s")

echo "-----> Provisioning containers"
docker compose --file docker-compose-dev.yaml up --build -d
echo ""
docker compose --file docker-compose-dev.yaml ps

ended_at=$(date +"%s")
echo "-----> Done in $((ended_at - started_at))s"
echo "-----> Logs: docker compose -f docker-compose-dev.yaml logs -f"
```

```bash
chmod +x start-dev.sh
./start-dev.sh