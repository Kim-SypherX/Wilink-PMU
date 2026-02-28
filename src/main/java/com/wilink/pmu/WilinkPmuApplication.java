package com.wilink.pmu;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class WilinkPmuApplication {

	public static void main(String[] args) {
		SpringApplication.run(WilinkPmuApplication.class, args);
	}

}
