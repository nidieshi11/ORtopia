FROM python:3.12-alpine3.22@sha256:a190708a2dec1bd18b1decb539f8e8f5407abaa9bf39cacda583f7f8c11db322
LABEL org.opencontainers.image.source="https://github.com/nidieshi11/ORtopia" org.opencontainers.image.version="1.0.0" org.opencontainers.image.title="ORtopia local evaluation"
WORKDIR /opt/ortopia
COPY evaluate.py ./evaluate.py
COPY data ./data
USER 65532:65532
ENTRYPOINT ["python3", "-IB", "/opt/ortopia/evaluate.py"]
CMD ["demo"]
