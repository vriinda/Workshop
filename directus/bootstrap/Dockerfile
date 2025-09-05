FROM alpine:3.19
RUN apk add --no-cache curl jq bash
WORKDIR /bootstrap
COPY bootstrap.sh /bootstrap/bootstrap.sh
ENTRYPOINT ["/bin/sh", "/bootstrap/bootstrap.sh"]

