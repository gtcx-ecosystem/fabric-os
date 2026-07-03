# GTCX demo environment — external GA demos on the real data platform
# (fabric-os ADR-002). Cost profile: 3 AZs (VPC module fixed layout),
# single-AZ RDS, NAT per module default.
environment = "demo"
region      = "af-south-1"

availability_zones = [
  "af-south-1a",
  "af-south-1b",
  "af-south-1c"
]

vpc_cidr = "10.2.0.0/16"

db_instance_class    = "db.t3.medium"
db_allocated_storage = 100

enable_multi_az = false

tags = {
  Owner      = "GTCX"
  CostCenter = "Demo"
  Compliance = "SOVEREIGN"
}
