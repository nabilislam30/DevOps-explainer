"""Estimated word timings for Kubernetes Interview Questions Ep 1 ("Five phases").

  python3 scripts/interview/k8s01_est_timing.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from est_timing import write

SECTIONS = [
    ("hook", "The interviewer asks what phases a pod can be in."),
    ("testing", "They're checking you know the Kubernetes data model, not just kubectl."),
    ("five", "There are 5."),
    ("pending", "Pending means the cluster has accepted the pod, but it isn't set up yet, maybe because it's waiting for a node or still pulling images."),
    ("running", "In Running, it's on a node with a container up or restarting."),
    ("done", "Succeeded and Failed mean every container has stopped, cleanly or not."),
    ("unknown", "Unknown usually means the node can't be reached."),
    ("wrong", "You won't find CrashLoopBackOff there. That's just what kubectl shows under STATUS, and the pod is still Running."),
    ("takeaway", "Status is for you. Phase is what Kubernetes stores."),
]
SPOKEN = {"CrashLoopBackOff": 28, "kubectl.": 15, "kubectl": 15, "5.": 10}
GLUE = {("data", "model"), ("not", "just"), ("pulling", "images"), ("a", "node"), ("the", "node"), ("the", "pod"),
        ("cleanly", "or"), ("or", "not"), ("under", "status"), ("still", "running"), ("kubernetes", "stores"), ("a", "container")}
write(SECTIONS, "src/episodes/interview/k8s01/vo.ts", spoken=SPOKEN, glue=GLUE, gap=6)
