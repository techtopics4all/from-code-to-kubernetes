# From Code to Kubernetes

The code for the Coder World tutorial **From Code to Kubernetes | Complete Hands-On Tutorial**.

We take a tiny Node.js API from a laptop to a 3-node Kubernetes cluster: build a Docker image, run a pod,
then a Deployment and a Service, scale it, update it with zero downtime, and test how Kubernetes recovers
from crashed pods and a dead node.

Every command in the video was really run, on Kubernetes 1.37 (k3s v1.37.4+k3s1), kubectl 1.38,
Docker 29 and Node.js 26.

## What's inside

```
app/                  the tasks API (Node.js 26, no dependencies)
  src/server.js       GET /, /tasks, /healthz, /readyz   POST /tasks, /crash
  Dockerfile
cluster/              a local 3-node k3s cluster plus an image registry, in Docker
  compose.yaml
  registries.yaml
k8s/
  pod.yaml            a single pod (to see what a pod is)
  deployment.yaml     3 replicas, requests/limits, probes, preStop pause (final version)
  service.yaml        NodePort 30080
  hpa.yaml            autoscaling on CPU
  broken/             three broken manifests for the troubleshooting part
```

Note: `k8s/deployment.yaml` is the final version from the end of the video (image 2.0.0 and the
`preStop` pause). In the video we start with image `1.0.0` and no `lifecycle` block.

## Run it

```bash
# 1. Try the API on your laptop
cd app && npm start            # http://localhost:3000

# 2. Start the cluster (from the cluster folder)
cd cluster
docker compose up -d
export KUBECONFIG=$PWD/output/kubeconfig.yaml
kubectl get nodes

# 3. Build and push the image (from the app folder)
docker build -t tasks-api:1.0.0 --build-arg VERSION=1.0.0 .
docker tag tasks-api:1.0.0 localhost:5000/tasks-api:1.0.0
docker push localhost:5000/tasks-api:1.0.0

# 4. Deploy (from the repo root)
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml
curl localhost:30080/

# Clean up
kubectl delete -f k8s/
cd cluster && docker compose down -v
```

The `deployment.yaml` here uses image `2.0.0`. Build and push that version too
(`--build-arg VERSION=2.0.0`, tag `2.0.0`), or change the tag in the file to `1.0.0`.

## Using another local cluster

Every `kubectl` command works the same on any cluster. Only getting the image into the cluster differs:

- **kind**: `kind load docker-image localhost:5000/tasks-api:1.0.0`
- **minikube**: `minikube image load localhost:5000/tasks-api:1.0.0`
- **Docker Desktop**: images you build locally are visible to its Kubernetes; set `imagePullPolicy: IfNotPresent`.

With kind or minikube, use `kubectl port-forward service/tasks-api 8080:80` instead of the NodePort.

## Useful commands from the video

```bash
kubectl get pods -o wide            # where each pod runs
kubectl describe pod <name>         # events: the first place to look
kubectl logs <name> --previous      # logs of the last crashed container
kubectl scale deployment tasks-api --replicas=6
kubectl set image deployment/tasks-api tasks-api=localhost:5000/tasks-api:2.0.0
kubectl rollout status|history|undo|restart deployment/tasks-api
kubectl top pods
```
